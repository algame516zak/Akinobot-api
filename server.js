const express = require('express');
const cors = require('cors');
const { Aki } = require('akinator-api'); // المكتبة الأكثر استقراراً حالياً

const app = express();
app.use(cors());
app.use(express.json());

// مخزن مؤقت للجلسات (في الذاكرة)
const games = {};

// 1. بدء اللعبة
app.get('/start', async (req, res) => {
    try {
        const region = 'ar'; // اللغة العربية
        const aki = new Aki({ region });
        await aki.start();

        // توليد معرف فريد للجلسة
        const sessionId = Date.now().toString();
        games[sessionId] = aki;

        res.json({
            sessionId: sessionId,
            question: aki.question,
            progress: aki.progress,
            step: aki.step
        });
    } catch (error) {
        console.error("Start Error:", error);
        res.status(500).json({ error: "فشل بدء اللعبة، حاول مرة أخرى." });
    }
});

// 2. إرسال الإجابة
app.get('/answer', async (req, res) => {
    try {
        const { sessionId, answerId } = req.query;
        const aki = games[sessionId];

        if (!aki) {
            return res.status(404).json({ error: "الجلسة غير موجودة أو انتهت." });
        }

        // إرسال الإجابة (0=نعم، 1=لا، 2=لا أعرف، 3=ربما، 4=ربما لا)
        await aki.step(parseInt(answerId));

        // التحقق هل وجد الشخصية (التخمين)
        if (aki.progress >= 95 || aki.step >= 78) {
            await aki.win();
            const guess = aki.answers[0]; // أول وأقوى تخمين
            
            res.json({
                isWin: true,
                name: guess.name,
                description: guess.description,
                image: guess.absolute_picture_path,
                progress: aki.progress
            });
            
            delete games[sessionId]; // تنظيف الذاكرة بعد الفوز
        } else {
            res.json({
                isWin: false,
                question: aki.question,
                progress: aki.progress,
                step: aki.step
            });
        }
    } catch (error) {
        console.error("Answer Error:", error);
        res.status(500).json({ error: "حدث خطأ أثناء معالجة الإجابة." });
    }
});

// تشغيل السيرفر
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

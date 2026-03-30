const express = require('express');
const cors = require('cors');
const { Aki } = require('aki-api');

const app = express();
app.use(cors());
app.use(express.json());

// مخزن للجلسات في الذاكرة
const games = {};

// المسار الرئيسي للترحيب والتأكد من عمل السيرفر
app.get('/', (req, res) => {
    res.send('سيرفر مارد الجزائر يعمل بنجاح! استخدم مسار /start لبدء التحدي.');
});

// 1. بدء اللعبة (Start)
app.get('/start', async (req, res) => {
    try {
        // قمنا بتغيير المنطقة إلى 'en' مؤقتاً لتجنب خطأ السيرفر العربي
        // يمكنك تجربة 'ar' لاحقاً إذا قام مطورو المكتبة بتحديثها
        const aki = new Aki({ region: 'en', childMode: false });
        await aki.start();

        const sessionId = Date.now().toString();
        games[sessionId] = aki;

        res.json({
            sessionId: sessionId,
            question: aki.question,
            progress: aki.progress,
            step: aki.step
        });
    } catch (error) {
        console.error("Start Error:", error.message);
        res.status(500).json({ error: "فشل الاتصال بسيرفر أكيناتور: " + error.message });
    }
});

// 2. إرسال الإجابة (Answer)
app.get('/answer', async (req, res) => {
    try {
        const { sessionId, answerId } = req.query;
        const aki = games[sessionId];

        if (!aki) {
            return res.status(404).json({ error: "انتهت صلاحية الجلسة، ابدأ من جديد." });
        }

        // إرسال رقم الإجابة (0=نعم، 1=لا...)
        await aki.step(parseInt(answerId));

        // التحقق من نسبة الفوز
        if (aki.progress >= 90 || aki.step >= 70) {
            const win = await aki.win();
            const guess = win.guesses[0];
            
            res.json({
                isWin: true,
                name: guess.name,
                description: guess.description,
                image: guess.absolute_picture_path
            });
            
            delete games[sessionId]; // حذف الجلسة لتوفير الذاكرة
        } else {
            res.json({
                isWin: false,
                question: aki.question,
                progress: aki.progress,
                step: aki.step
            });
        }
    } catch (error) {
        console.error("Answer Error:", error.message);
        res.status(500).json({ error: "حدث خطأ أثناء معالجة الإجابة." });
    }
});

// تحديد المنفذ وتشغيل السيرفر
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

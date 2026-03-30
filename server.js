const express = require('express');
const cors = require('cors');
const { Aki } = require('akinator-api');

const app = express();
app.use(cors());
app.use(express.json());

const games = {};

// الصفحة الرئيسية للتأكد من عمل السيرفر
app.get('/', (req, res) => {
    res.send('سيرفر مارد الجزائر يعمل! استخدم /start للبدء.');
});

// 1. بدء اللعبة (تلقائي بدون Region)
app.get('/start', async (req, res) => {
    try {
        // ترك الأقواس فارغة يجعل المكتبة تختار السيرفر الافتراضي المستقر
        const aki = new Aki(); 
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
        res.status(500).json({ error: "خطأ في السيرفر: " + error.message });
    }
});

// 2. إرسال الإجابة
app.get('/answer', async (req, res) => {
    try {
        const { sessionId, answerId } = req.query;
        const aki = games[sessionId];

        if (!aki) {
            return res.status(404).json({ error: "الجلسة انتهت." });
        }

        await aki.step(parseInt(answerId));

        // إذا وصل التقدم لـ 80% أو أكثر، نعتبره فوزاً
        if (aki.progress >= 80) {
            const win = await aki.win();
            const guess = win.guesses[0];
            
            res.json({
                isWin: true,
                name: guess.name,
                description: guess.description,
                image: guess.absolute_picture_path
            });
            
            delete games[sessionId];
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
        res.status(500).json({ error: "خطأ في المعالجة." });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

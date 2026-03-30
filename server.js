const express = require('express');
const cors = require('cors');
const { Aki } = require('aki-api');

const app = express();
app.use(cors());
app.use(express.json());

const games = {};

app.get('/start', async (req, res) => {
    try {
        const aki = new Aki({ region: 'ar' }); // اللغة العربية
        await aki.start();
        const sessionId = Date.now().toString();
        games[sessionId] = aki;

        res.json({
            sessionId,
            question: aki.question,
            progress: aki.progress
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.get('/answer', async (req, res) => {
    try {
        const { sessionId, answerId } = req.query;
        const aki = games[sessionId];
        if (!aki) return res.status(404).json({ error: "Session Expired" });

        await aki.step(parseInt(answerId));

        if (aki.progress >= 95) {
            const win = await aki.win();
            res.json({
                isWin: true,
                name: win.guesses[0].name,
                description: win.guesses[0].description,
                image: win.guesses[0].absolute_picture_path
            });
            delete games[sessionId];
        } else {
            res.json({
                isWin: false,
                question: aki.question,
                progress: aki.progress
            });
        }
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server Live on port ${PORT}`));

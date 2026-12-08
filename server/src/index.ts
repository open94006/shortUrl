import express from 'express';
import cors from 'cors';

const app = express();
const PORT = 5100;

const corsOptions = {
    origin: 'http://localhost:5175', // 預設前端的 port 為 5173
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true, // 允許攜帶 cookie
};

app.use(cors(corsOptions));
app.use(express.json());

app.post('/api/shortUrl', (req, res) => {
    console.log(req.body);
    res.json({ new_url: 'new_one' });
});

app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});

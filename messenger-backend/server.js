const express = require('express');
const app = express();
app.use(express.json());

// Временная база данных в памяти (для продакшна лучше использовать MongoDB / PostgreSQL)
const users = []; // { id, name, phoneNumber, code }
const messages = []; // { senderId, recipientId, text, timestamp }

// 1. Регистрация / Вход по номеру телефона
app.post('/api/register', (req, res) => {
    const { name, phoneNumber } = req.body;
    if (!phoneNumber || !name) {
        return res.status(400).json({ error: 'Укажите имя и номер телефона' });
    }

    // Проверяем, есть ли уже такой пользователь
    let user = users.find(u => u.phoneNumber === phoneNumber);
    if (!user) {
        // Генерируем уникальный 6-значный код
        let code;
        do {
            code = Math.floor(100000 + Math.random() * 900000).toString();
        } while (users.some(u => u.code === code));

        user = {
            id: 'user_' + Date.now(),
            name,
            phoneNumber,
            code
        };
        users.push(user);
    } else {
        user.name = name; // обновим имя если изменилось
    }

    res.json(user);
});

// 2. Добавление друга по 6-значному коду
app.post('/api/add-friend', (req, res) => {
    const { code } = req.body;
    const friend = users.find(u => u.code === code);

    if (!friend) {
        return res.status(404).json({ error: 'Пользователь с таким 6-значным кодом не найден' });
    }

    res.json({
        id: friend.id,
        name: friend.name,
        code: friend.code,
        isOnline: true
    });
});

// 3. Отправка сообщения
app.post('/api/messages', (req, res) => {
    const { senderId, recipientId, text } = req.body;
    const msg = {
        id: 'msg_' + Date.now(),
        senderId,
        recipientId,
        text,
        timestamp: Date.now()
    };
    messages.push(msg);
    res.json(msg);
});

// 4. Получение сообщений
app.get('/api/messages/:userId/:friendId', (req, res) => {
    const { userId, friendId } = req.params;
    const chatMessages = messages.filter(m =>
        (m.senderId === userId && m.recipientId === friendId) ||
        (m.senderId === friendId && m.recipientId === userId)
    );
    res.json(chatMessages);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

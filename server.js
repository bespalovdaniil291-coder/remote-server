const WebSocket = require('ws');

const PORT = process.env.PORT || 3000;
const wss = new WebSocket.Server({ port: PORT });

const rooms = new Map();

wss.on('connection', (ws) => {
  let currentRoom = null;
  let role = null;

  ws.on('message', (message) => {
    const msgStr = message.toString();

    if (msgStr.startsWith('JOIN_ROOM:')) {
      const parts = msgStr.split(':');
      const roomCode = parts[1];
      role = parts[2];
      currentRoom = roomCode;

      if (!rooms.has(roomCode)) {
        rooms.set(roomCode, { host: null, client: null });
      }

      const room = rooms.get(roomCode);

      if (role === 'HOST') {
        room.host = ws;
        console.log(`Хост в комнате: ${roomCode}`);
      } else {
        room.client = ws;
        console.log(`Клиент в комнате: ${roomCode}`);

        if (room.host && room.host.readyState === WebSocket.OPEN) {
          room.host.send('CLIENT_CONNECTED');
        }
      }
    } else if (msgStr.startsWith('CMD:')) {
      if (currentRoom && rooms.has(currentRoom)) {
        const room = rooms.get(currentRoom);

        if (role === 'CLIENT' && room.host && room.host.readyState === WebSocket.OPEN) {
          room.host.send(msgStr);
        } else if (role === 'HOST' && room.client && room.client.readyState === WebSocket.OPEN) {
          room.client.send(msgStr);
        }
      }
    }
  });

  ws.on('close', () => {
    if (currentRoom && rooms.has(currentRoom)) {
      const room = rooms.get(currentRoom);

      if (role === 'HOST') room.host = null;
      if (role === 'CLIENT') room.client = null;

      if (!room.host && !room.client) rooms.delete(currentRoom);
    }
  });
});

console.log(`Сервер запущен на порту ${PORT}`);

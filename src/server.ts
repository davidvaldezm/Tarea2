import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";
import { ROOMS } from "./rooms.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);

const PORT = process.env.PORT || 3000;

// Static
app.use(express.static(path.join(__dirname, "..", "public")));

// API: listar salas
app.get("/api/rooms", (_req, res) => {
  res.json(ROOMS);
});

io.on("connection", (socket) => {
  // Guardaremos datos en socket.data
  socket.data.username = undefined as string | undefined;
  socket.data.room = undefined as string | undefined;

  socket.on("joinRoom", (payload: { username: string; roomId: string }) => {
    const { username, roomId } = payload;

    // abandonar si ya estaba en otra
    if (socket.data.room) {
      socket.leave(socket.data.room);
    }

    socket.data.username = username;
    socket.data.room = roomId;

    socket.join(roomId);

    // Notificar entrada
    io.to(roomId).emit("system", {
      text: `🔵 ${username} se unió a la sala`,
      ts: new Date().toISOString()
    });
  });

  socket.on("message", (payload: { text: string; ts?: string }) => {
    const { text } = payload;
    const username = socket.data.username;
    const roomId = socket.data.room;
    if (!username || !roomId) return;

    io.to(roomId).emit("message", {
      username,
      text,
      ts: new Date().toISOString()
    });
  });

  socket.on("leaveRoom", () => {
    const username = socket.data.username;
    const roomId = socket.data.room;
    if (roomId) {
      socket.leave(roomId);
      io.to(roomId).emit("system", {
        text: `🔴 ${username} salió de la sala`,
        ts: new Date().toISOString()
      });
      socket.data.room = undefined;
    }
  });

  socket.on("disconnecting", () => {
    const username = socket.data.username;
    const roomId = socket.data.room;
    if (username && roomId && socket.rooms.has(roomId)) {
      io.to(roomId).emit("system", {
        text: `⚫ ${username} se desconectó`,
        ts: new Date().toISOString()
      });
    }
  });
});

httpServer.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});

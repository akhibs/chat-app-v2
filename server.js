const { WebSocketServer } = require("ws");
const { randomBytes } = require("crypto");
const { cursorTo } = require("readline");

const wss = new WebSocketServer({ port: 8080 });

const rooms = {};

function generateToken() {
  return randomBytes(4).toString("hex");
}

wss.on("connection", (ws) => {
  currentRoom = null;

  ws.on("message", (data) => {
    let msg;

    try {
      msg = JSON.parse(data.toString());
    } catch {
      ws.send(JSON.stringify({ type: "error", text: "send JSON" }));
      return;
    }

    //??CREATE A NEW ROOM
    if (msg.type === "create") {
      const token = generateToken();
      ws.username = msg.username || "Anonymous";
      rooms[token] = [ws];
      currentRoom = token;

      ws.send(
        JSON.stringify({
          type: "created",
          token,
          text: `Room created. Share this token: ${token}`,
        }),
      );
      console.log(`Room created: ${token}`);
      return;
    }

    //JOIN AN EXISTING ROOM
    if (msg.type === "join") {
      const { token } = msg;

      if (!rooms[token]) {
        ws.send(JSON.stringify({ type: "error", text: "Room not found" }));
        return;
      }

      ws.username = msg.username || "anonymoua";
      rooms[token].push(ws);
      currentRoom = token;

      ws.send(
        JSON.stringify({
          type: "JOined",
          text: `Joined room ${token}`,
        }),
      );
      console.log(
        `Client joined room: ${token}. Members: ${rooms[token].length}`,
      );
      return;
    }

    //CHAT MESSAGE
    if (msg.type === "message") {
      if (!currentRoom) {
        ws.send(JSON.stringify({ type: "error", text: "Not in a room" }));
        return;
      }

      rooms[currentRoom].forEach((client) => {
        if (client !== ws && client.readyState === 1) {
          client.send(
            JSON.stringify({
              type: "message",
              username: ws.username,
              text: msg.text,
            }),
          );
        }
      });
    }
  });

  ws.on("close", () => {
    if (!currentRoom || !rooms[currentRoom]) return;

    rooms[currentRoom] = rooms[currentRoom].filter((c) => c !== ws);

    if (rooms[currentRoom].length === 0) {
      delete rooms[currentRoom];
      console.log(`Room ${currentRoom} deleted`);
    }
  });
});

console.log("server running on ws://localhost:8080");

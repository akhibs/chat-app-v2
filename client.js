const WebSocket = require("ws");
const readline = require("readline");
const { type } = require("os");

const SERVER = "ws://localhost:8080";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(question) {
  return new Promise((resolve) => rl.question(question, resolve));
}

async function main() {
  const action = await ask(
    "Type 'create' to start a room or 'join' to join one:",
  );

  const username = await ask("Enter your username: ");

  const ws = new WebSocket(SERVER);

  ws.on("open", async () => {
    if (action.trim() === "create") {
      ws.send(JSON.stringify({ type: "create", username }));
    } else {
      const token = await ask("enter token: ");
      ws.send(JSON.stringify({ type: "join", token: token.trim(), username }));
    }

    //READ terminal input and send as chat
    rl.on("line", (line) => {
      ws.send(JSON.stringify({ type: "message", text: line }));
    });
  });

  ws.on("message", (data) => {
    const msg = JSON.parse(data.toString());

    if (msg.type === "created") {
      console.log(`\n${msg.text}\n`);
    } else if (msg.type === "joined") {
      console.log(`\n${msg.text}\n`);
    } else if (msg.type === "message") {
      console.log(`${msg.username}: ${msg.text}`);
    } else if (msg.type === "system") {
      console.log(`***${msg.text}***`);
    } else if (msg.type === "error") {
      console.log(`ERROR: ${msg.text}`);
    }
  });

  ws.on("close", () => {
    console.log("Diconnected from server.");
    rl.close();
    process.exit(0);
  });
}

main();

import app from "./app.js";
import { connectToDatabase } from "./config/db.js";

const port = Number(process.env.PORT ?? 5000);

async function startServer() {
  await connectToDatabase();

  app.listen(port, () => {
    console.info(`Server listening on http://localhost:${port}`);
  });
}

startServer();

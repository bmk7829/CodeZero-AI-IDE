import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sprintpulse';

async function startServer() {
  try {
    await connectDB(MONGO_URI);
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`SprintPulse API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start SprintPulse API:', err.message);
    process.exit(1);
  }
}

startServer();

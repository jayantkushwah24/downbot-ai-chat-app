import { app } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

try {
  await connectDB();
  app.listen(env.PORT, () => {
    console.log(`Downbot API listening on http://localhost:${env.PORT}`);
  });
} catch (error) {
  console.error('Failed to start the Downbot API.', error);
  process.exitCode = 1;
}

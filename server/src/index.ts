import app from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';

async function start() {
  try {
    await prisma.$connect();
    console.log('Connected to PostgreSQL database');

    app.listen(env.port, () => {
      console.log(`SubTrack API server running on http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();

import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import paymentRouter from './routes/payments.js';

dotenv.config();
dotenv.config({ path: '../.env' });

const app = express();
const port = Number(process.env.PORT ?? 4000);
const allowedOrigins = (process.env.CLIENT_ORIGIN ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: allowedOrigins.length > 0 ? allowedOrigins : false }));
app.use(express.json({ limit: '16kb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'northstar-pay-mock-gateway',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'not-connected',
  });
});

app.use('/api', paymentRouter);
app.use((_req, res) => {
  res.status(404).json({
    error: 'NOT_FOUND',
    message: 'The requested resource was not found.',
  });
});

app.use((
  _error: unknown,
  _req: express.Request,
  res: express.Response,
  _next: express.NextFunction,
) => {
  if (res.headersSent) return;
  res.status(400).json({
    error: 'BAD_REQUEST',
    message: 'The request could not be processed. Please check the submitted data.',
  });
});

async function startServer(): Promise<void> {
  if (process.env.MONGODB_URI) {
    try {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log('MongoDB transaction persistence connected.');
    } catch {
      console.warn('MongoDB connection failed. The mock gateway will continue without database persistence.');
    }
  } else {
    console.info('MONGODB_URI not set. The mock gateway will use browser-only transaction history.');
  }

  app.listen(port, () => {
    console.log(`Northstar mock gateway listening on port ${port}`);
  });
}

void startServer();

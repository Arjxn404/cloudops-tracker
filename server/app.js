import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import mongoose from 'mongoose';

const app = express();

app.use(cors());
app.use(express.json({ limit: '100kb' }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    },
  });
});

// Unknown routes
app.use((req, res) => {
  res.status(404).json({ success: false, error: { message: 'Route not found' } });
});

// Central error handler (Express recognises it by its 4 arguments)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const hideDetails = statusCode === 500 && process.env.NODE_ENV === 'production';
  if (statusCode === 500) console.error(err);
  res.status(statusCode).json({
    success: false,
    error: { message: hideDetails ? 'Internal server error' : err.message },
  });
});

export default app;

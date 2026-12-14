import express from 'express';
import { requestLogger } from './middleware/logger.js';
import { unknownEndpoint, errorHandler } from './middleware/errorHandler.js';
import authRouter from './routes/auth.js';
import gearsRouter from './routes/gears.js';

const app = express();

// 1. Serve static frontend files from public/
app.use(express.static('public'));

// 2. Parse JSON request bodies BEFORE logger and routes
app.use(express.json());

// 3. Log incoming requests
app.use(requestLogger);

// 4. API Routes
app.use('/api/auth', authRouter);
app.use('/api/gears', gearsRouter);

// 5. Unknown endpoint (404) — runs only if no route matched
app.use(unknownEndpoint);

// 6. Central error handler — must be LAST
app.use(errorHandler);

export default app;

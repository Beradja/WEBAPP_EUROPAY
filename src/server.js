import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import authRoutes from './routes/auth.js';
import walletRoutes from './routes/wallet.js';
import cardsRoutes from './routes/cards.js';
import chatRoutes from './routes/chat.js';
import webhookRoutes from './routes/webhooks.js';
import saveRoutes from './routes/save.js';
import linkedAccountsRoutes from './routes/linked-accounts.js';
import merchantRoutes from './routes/merchant.js';
import activityRoutes from './routes/activity.js';
import offersRoutes from './routes/offers.js';
import settingsRoutes from './routes/settings.js';
import paylaterRoutes from './routes/paylater.js';
import p2pRoutes from './routes/p2p.js';
import insuranceRoutes from './routes/insurance.js';
import redpacketRoutes from './routes/redpacket.js';
import rewardsRoutes from './routes/rewards.js';
import referralRoutes from './routes/referral.js';
import creditscoreRoutes from './routes/creditscore.js';
import notificationsRoutes from './routes/notifications.js';
import lifestyleRoutes from './routes/lifestyle.js';

const app = express();
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') || '*', credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Generous global limit, tighter limit on auth endpoints to slow down credential stuffing / spam signups
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false }));
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });
app.use('/auth/login', authLimiter);
app.use('/auth/signup', authLimiter);

app.get('/health', (req, res) => res.json({ ok: true, service: 'europay-backend' }));

app.use('/auth', authRoutes);
app.use('/wallet', walletRoutes);
app.use('/cards', cardsRoutes);
app.use('/chat', chatRoutes);
app.use('/webhooks', webhookRoutes);
app.use('/save', saveRoutes);
app.use('/linked-accounts', linkedAccountsRoutes);
app.use('/merchant', merchantRoutes);
app.use('/activity', activityRoutes);
app.use('/offers', offersRoutes);
app.use('/settings', settingsRoutes);
app.use('/paylater', paylaterRoutes);
app.use('/p2p', p2pRoutes);
app.use('/insurance', insuranceRoutes);
app.use('/redpacket', redpacketRoutes);
app.use('/rewards', rewardsRoutes);
app.use('/referral', referralRoutes);
app.use('/creditscore', creditscoreRoutes);
app.use('/notifications', notificationsRoutes);
app.use('/lifestyle', lifestyleRoutes);

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// Central error handler — never leak internals to the client
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`EuroPay backend listening on http://localhost:${port}`));

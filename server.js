require('dotenv').config();

const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');

const { connectDatabase } = require('./config/database');
const eventRoutes = require('./routes/eventRoutes');
const registrationRoutes = require('./routes/registrationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { requireAdminPage, isAdminAuthenticated } = require('./middleware/authMiddleware');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.use('/api/events', eventRoutes);
  app.use('/api/events', registrationRoutes);
  app.use('/api/admin', adminRoutes);

  app.get('/admin-dashboard.html', requireAdminPage, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin-dashboard.html'));
  });

  app.get('/admin', requireAdminPage, (req, res) => {
    res.redirect('/admin-dashboard.html');
  });

  app.get('/admin-login.html', (req, res) => {
    if (isAdminAuthenticated(req)) {
      return res.redirect('/admin-dashboard.html');
    }
    return res.sendFile(path.join(__dirname, 'public', 'admin-login.html'));
  });

  app.use(express.static(path.join(__dirname, 'public')));

  app.use('/api', notFoundHandler);

  app.use((req, res) => {
    res.status(404).sendFile(path.join(__dirname, 'public', 'index.html'));
  });

  app.use(errorHandler);

  return app;
}

async function startServer() {
  try {
    await connectDatabase();
    console.log('تم الاتصال بقاعدة بيانات MongoDB بنجاح.');

    const app = createApp();
    const port = process.env.PORT || 3000;

    app.listen(port, () => {
      console.log(`خادم منصة حاضر يعمل على المنفذ ${port}`);
    });
  } catch (error) {
    console.error('فشل تشغيل خادم منصة حاضر:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = {
  createApp,
  startServer
};

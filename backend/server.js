require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const Registration = require('./models/Registration');
const { badRequest, notFound } = require('./utils/helpers');
const { syncWorkshopBooked, syncAllWorkshopBooked } = require('./utils/bookings');

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/workshoply';

const app = express();
app.use(cors());
app.use(express.json({ limit: '50kb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});

// ---------- API routes (one file per area) ----------
app.use('/api/auth', require('./routes/auth'));
app.use('/api/workshops', require('./routes/workshops'));
app.use('/api/registrations', require('./routes/registrations'));

// ================= STATIC FRONT-END + ERRORS =================

app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'main.html'));
});

app.use('/api', (req, res) => notFound(res, 'Route not found'));

app.use((req, res) => res.status(404).send('Page not found'));

app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') {
    return badRequest(
      res,
      Object.values(err.errors).map((e) => e.message).join('. ')
    );
  }

  if (err.name === 'CastError')
    return badRequest(res, `Invalid value for ${err.path}`);

  if (err.code === 11000) {
    if (err.keyPattern && err.keyPattern.email) {
      return res.status(409).json({
        error: 'This email is already registered'
      });
    }

    return res.status(409).json({
      error: 'You are already registered for this workshop'
    });
  }

  if (err.type === 'entity.parse.failed')
    return badRequest(res, 'Request body is not valid JSON');

  if (err.type === 'entity.too.large')
    return badRequest(res, 'Request body is too large');

  console.error(err);
  res.status(500).json({ error: 'Server error' });
});

module.exports = app;

// ================= SERVER START =================

if (require.main === module) {
  mongoose.connect(MONGODB_URI)
    .then(async () => {
      // Watch for registrations deleted directly from MongoDB.
      const registrationStream = Registration.watch(
        [{ $match: { operationType: 'delete' } }],
        { fullDocumentBeforeChange: 'required' }
      );

      registrationStream.on('change', async (change) => {
        try {
          const deletedRegistration = change.fullDocumentBeforeChange;

          if (deletedRegistration?.workshop) {
            await syncWorkshopBooked(deletedRegistration.workshop);

            console.log(
              'Workshop booking count synchronized after deletion.'
            );
          }
        } catch (err) {
          console.error(
            'Could not synchronize workshop bookings:',
            err.message
          );
        }
      });

      registrationStream.on('error', (err) => {
        console.error(
          'Registration change stream error:',
          err.message
        );
      });

      // Fix any outdated counts from deletions while the server was offline.
      await syncAllWorkshopBooked();

      app.listen(PORT, () => {
        console.log(`Workshoply running on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Could not connect to MongoDB:', err.message);
      process.exit(1);
    });
}

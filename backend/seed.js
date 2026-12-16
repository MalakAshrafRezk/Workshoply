require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Workshop = require('./models/Workshop');
const Registration = require('./models/Registration');
const User = require('./models/User');
const workshops = require('./data');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/workshoply';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@workshoply.com').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin12345';

(async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    await Registration.deleteMany({});
    await Workshop.deleteMany({});
    await User.deleteMany({});
    await User.syncIndexes();
    await Registration.syncIndexes();
    const created = await Workshop.insertMany(workshops);
    await User.create({ name: 'Workshoply Admin', email: ADMIN_EMAIL, passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10), role: 'admin' });
    console.log(`Seeded ${created.length} workshops into "${mongoose.connection.name}".`);
    console.log(`Admin account: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();

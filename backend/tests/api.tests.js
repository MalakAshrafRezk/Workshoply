// API tests (Node's built-in test runner). They use a SEPARATE database, which is wiped at the start:
//   MONGODB_URI_TEST (default mongodb://127.0.0.1:27017/workshoply_test)
// Run with:  npm test   (MongoDB must be running)
process.env.NODE_ENV = 'test';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const app = require('../server');
const User = require('../models/User');
const Workshop = require('../models/Workshop');
const Registration = require('../models/Registration');

let server, base, adminToken, aliToken, saraToken, workshop;
const FUTURE = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
const PAST = '2020-01-01';

async function call(method, path, body, token) {
  const res = await fetch(base + '/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)
  });
  let data = null; try { data = await res.json(); } catch (e) { /* empty */ }
  return { status: res.status, data };
}
const newWorkshop = (extra = {}) => ({ title: 'Test Workshop', category: 'Design', instructor: 'Tester', date: FUTURE, time: '10:00 AM', price: 100, seats: 5, description: 'A workshop created by the automated tests.', ...extra });
const signup = async (name, email) => (await call('POST', '/auth/register', { name, email, password: 'Passw0rdX' })).data.token;

before(async () => {
  await mongoose.connect(process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/workshoply_test');
  await mongoose.connection.dropDatabase();
  await Promise.all([User.syncIndexes(), Registration.syncIndexes(), Workshop.syncIndexes()]);
  await User.create({ name: 'Admin User', email: 'admin@test.com', passwordHash: await bcrypt.hash('Admin12345', 10), role: 'admin' });
  server = app.listen(0); base = 'http://127.0.0.1:' + server.address().port;
  adminToken = (await call('POST', '/auth/login', { email: 'admin@test.com', password: 'Admin12345' })).data.token;
  aliToken = await signup('Ali Hassan', 'ali@test.com');
  saraToken = await signup('Sara Nabil', 'sara@test.com');
  workshop = (await call('POST', '/workshops', newWorkshop({ seats: 3 }), adminToken)).data;
});
after(async () => { server.close(); await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

// ---------------- auth ----------------
test('register: returns token, never the password hash, and ignores a requested role', async () => {
  const r = await call('POST', '/auth/register', { name: 'Eve Evil', email: 'eve@test.com', password: 'Passw0rdX', role: 'admin' });
  assert.equal(r.status, 201);
  assert.equal(r.data.user.role, 'user');
  assert.ok(r.data.token);
  assert.ok(!JSON.stringify(r.data).includes('passwordHash'));
});
test('register: weak password, bad email, missing fields -> 400', async () => {
  assert.equal((await call('POST', '/auth/register', { name: 'Ab Cd', email: 'a@b.com', password: 'short1' })).status, 400);
  assert.equal((await call('POST', '/auth/register', { name: 'Ab Cd', email: 'a@b.com', password: 'onlyletters' })).status, 400);
  assert.equal((await call('POST', '/auth/register', { name: 'Ab Cd', email: 'nope', password: 'Passw0rdX' })).status, 400);
  assert.equal((await call('POST', '/auth/register', {})).status, 400);
});
test('register: duplicate email -> 409', async () => {
  assert.equal((await call('POST', '/auth/register', { name: 'Ali Again', email: 'ALI@test.com', password: 'Passw0rdX' })).status, 409);
});
test('login: success, wrong password, unknown user, injection attempt', async () => {
  assert.equal((await call('POST', '/auth/login', { email: 'ali@test.com', password: 'Passw0rdX' })).status, 200);
  assert.equal((await call('POST', '/auth/login', { email: 'ali@test.com', password: 'wrong-pass1' })).status, 401);
  assert.equal((await call('POST', '/auth/login', { email: 'nobody@test.com', password: 'Passw0rdX' })).status, 401);
  assert.equal((await call('POST', '/auth/login', { email: { $ne: null }, password: { $ne: null } })).status, 400);
});
test('me: needs a valid token', async () => {
  assert.equal((await call('GET', '/auth/me')).status, 401);
  assert.equal((await call('GET', '/auth/me', undefined, 'garbage')).status, 401);
  const r = await call('GET', '/auth/me', undefined, aliToken);
  assert.equal(r.status, 200); assert.equal(r.data.user.email, 'ali@test.com');
});

// ---------------- workshops ----------------
test('workshops: public list, category filter, search, injection is ignored', async () => {
  assert.ok((await call('GET', '/workshops')).data.length >= 1);
  assert.ok((await call('GET', '/workshops?category=Design')).data.every((w) => w.category === 'Design'));
  assert.equal((await call('GET', '/workshops?category=Business')).data.length, 0);
  assert.equal((await call('GET', '/workshops?search=zzzz')).data.length, 0);
  const inj = await call('GET', '/workshops?category[$ne]=Design');
  assert.equal(inj.status, 200); assert.ok(inj.data.length >= 1);
});
test('workshops: get one, bad id -> 400, unknown id -> 404', async () => {
  assert.equal((await call('GET', '/workshops/' + workshop._id)).status, 200);
  assert.equal((await call('GET', '/workshops/abc')).status, 400);
  assert.equal((await call('GET', '/workshops/abcdefghijkl')).status, 400); // 12 chars: not a real ObjectId
  assert.equal((await call('GET', '/workshops/64b64b64b64b64b64b64b64b')).status, 404);
});
test('workshops: write routes need an admin', async () => {
  assert.equal((await call('POST', '/workshops', newWorkshop())).status, 401);
  assert.equal((await call('POST', '/workshops', newWorkshop(), aliToken)).status, 403);
  assert.equal((await call('PUT', '/workshops/' + workshop._id, { price: 1 }, aliToken)).status, 403);
  assert.equal((await call('DELETE', '/workshops/' + workshop._id, undefined, aliToken)).status, 403);
  assert.equal((await call('DELETE', '/workshops/' + workshop._id)).status, 401);
});
test('workshops: admin validation errors -> 400', async () => {
  assert.equal((await call('POST', '/workshops', { title: 'x' }, adminToken)).status, 400);
  assert.equal((await call('POST', '/workshops', newWorkshop({ category: 'Cooking' }), adminToken)).status, 400);
  assert.equal((await call('POST', '/workshops', newWorkshop({ price: -5 }), adminToken)).status, 400);
  assert.equal((await call('POST', '/workshops', newWorkshop({ seats: 2.5 }), adminToken)).status, 400);
  assert.equal((await call('POST', '/workshops', newWorkshop({ time: 'noon' }), adminToken)).status, 400);
  assert.equal((await call('POST', '/workshops', newWorkshop({ image: 'javascript:alert(1)' }), adminToken)).status, 400);
  assert.equal((await call('POST', '/workshops', newWorkshop({ date: PAST }), adminToken)).status, 400);
  assert.equal((await call('POST', '/workshops', newWorkshop({ date: 'not-a-date' }), adminToken)).status, 400);
  assert.equal((await call('POST', '/workshops', '{bad json', adminToken)).status, 400);
});
test('workshops: client cannot set "booked"; admin can edit and delete', async () => {
  const c = await call('POST', '/workshops', newWorkshop({ booked: 99 }), adminToken);
  assert.equal(c.status, 201); assert.equal(c.data.booked, 0);
  const u = await call('PUT', '/workshops/' + c.data._id, { price: 250 }, adminToken);
  assert.equal(u.status, 200); assert.equal(u.data.price, 250);
  assert.equal((await call('PUT', '/workshops/' + c.data._id, { category: 'Nope' }, adminToken)).status, 400);
  assert.equal((await call('PUT', '/workshops/64b64b64b64b64b64b64b64b', { price: 1 }, adminToken)).status, 404);
  assert.equal((await call('DELETE', '/workshops/' + c.data._id, undefined, adminToken)).status, 200);
  assert.equal((await call('DELETE', '/workshops/' + c.data._id, undefined, adminToken)).status, 404);
});

// ---------------- registrations ----------------
test('registrations: login required', async () => {
  assert.equal((await call('POST', '/registrations', { workshop: workshop._id, seats: 1 })).status, 401);
  assert.equal((await call('GET', '/registrations')).status, 401);
});
test('registrations: input errors -> 400 / 404', async () => {
  assert.equal((await call('POST', '/registrations', { seats: 1 }, aliToken)).status, 400);
  assert.equal((await call('POST', '/registrations', { workshop: 'abc', seats: 1 }, aliToken)).status, 400);
  assert.equal((await call('POST', '/registrations', { workshop: workshop._id, seats: 6 }, aliToken)).status, 400);
  assert.equal((await call('POST', '/registrations', { workshop: workshop._id, seats: 0 }, aliToken)).status, 400);
  assert.equal((await call('POST', '/registrations', { workshop: workshop._id, seats: 1.5 }, aliToken)).status, 400);
  assert.equal((await call('POST', '/registrations', { workshop: workshop._id, seats: 1, phone: 'abc' }, aliToken)).status, 400);
  assert.equal((await call('POST', '/registrations', { workshop: '64b64b64b64b64b64b64b64b', seats: 1 }, aliToken)).status, 404);
  assert.equal((await call('GET', '/workshops/' + workshop._id)).data.seatsLeft, 3); // failed attempts reserved nothing
});
test('registrations: booking, duplicate, overbooking, privacy and cancelling', async () => {
  const a = await call('POST', '/registrations', { workshop: workshop._id, name: 'Ali Hassan', phone: '01012345678', seats: 2, email: 'hacker@test.com' }, aliToken);
  assert.equal(a.status, 201);
  assert.equal(a.data.email, 'ali@test.com');         // email comes from the account, not the request
  assert.equal(a.data.totalPrice, 200);
  assert.equal((await call('GET', '/workshops/' + workshop._id)).data.seatsLeft, 1);

  assert.equal((await call('POST', '/registrations', { workshop: workshop._id, seats: 1 }, aliToken)).status, 409); // duplicate
  const over = await call('POST', '/registrations', { workshop: workshop._id, seats: 2 }, saraToken);
  assert.equal(over.status, 409); assert.match(over.data.error, /Only 1 seat/);

  assert.equal((await call('GET', '/registrations', undefined, aliToken)).data.length, 1);
  assert.equal((await call('GET', '/registrations', undefined, saraToken)).data.length, 0);    // Sara cannot see Ali's data
  assert.ok((await call('GET', '/registrations', undefined, adminToken)).data.length >= 1);     // admin sees everything
  assert.equal((await call('GET', '/registrations?workshop=abc', undefined, adminToken)).status, 400);

  assert.equal((await call('DELETE', '/registrations/' + a.data._id, undefined, saraToken)).status, 403);
  assert.equal((await call('DELETE', '/registrations/abc', undefined, aliToken)).status, 400);
  assert.equal((await call('DELETE', '/registrations/64b64b64b64b64b64b64b64b', undefined, aliToken)).status, 404);
  assert.equal((await call('DELETE', '/registrations/' + a.data._id, undefined, aliToken)).status, 200);
  assert.equal((await call('GET', '/workshops/' + workshop._id)).data.seatsLeft, 3);            // seats returned
});
test('registrations: the last seat cannot be taken twice at the same time', async () => {
  const w = (await call('POST', '/workshops', newWorkshop({ title: 'Last Seat', seats: 1 }), adminToken)).data;
  const results = await Promise.all([aliToken, saraToken].map((t) => call('POST', '/registrations', { workshop: w._id, seats: 1 }, t)));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.equal((await call('GET', '/workshops/' + w._id)).data.seatsLeft, 0);
});
test('registrations: deleting a workshop removes its bookings', async () => {
  const w = (await call('POST', '/workshops', newWorkshop({ title: 'To Delete' }), adminToken)).data;
  await call('POST', '/registrations', { workshop: w._id, seats: 1 }, aliToken);
  await call('DELETE', '/workshops/' + w._id, undefined, adminToken);
  assert.equal(await Registration.countDocuments({ workshop: w._id }), 0);
});
test('unknown API route -> 404', async () => {
  assert.equal((await call('GET', '/nothing')).status, 404);
});

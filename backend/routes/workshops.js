// Workshops API (Person 2).
const express = require('express');
const Workshop = require('../models/Workshop');
const Registration = require('../models/Registration');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { escapeRegex, badRequest, notFound, checkId, text, startOfToday } = require('../utils/helpers');

const router = express.Router();

const WRITABLE = [
  'title', 'category', 'instructor', 'date', 'time',
  'price', 'seats', 'level', 'image', 'description', 'learn'
];

const pick = (body) => {
  const data = {};
  WRITABLE.forEach((k) => {
    if (body && body[k] !== undefined) data[k] = body[k];
  });
  if (typeof data.learn === 'string') {
    data.learn = data.learn.split('\n').map((s) => s.trim()).filter(Boolean);
  }
  return data;
};


// GET /api/workshops?category=&search=&sort=date|price|seats&limit=
router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    const category = text(req.query.category);
    const search = text(req.query.search);

    if (category && category !== 'All')
      filter.category = category;

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { title: rx },
        { instructor: rx }
      ];
    }

    let list = await Workshop.find(filter).sort({ date: 1 });

    if (req.query.sort === 'price')
      list.sort((a, b) => a.price - b.price);

    if (req.query.sort === 'seats')
      list.sort((a, b) => b.seatsLeft - a.seatsLeft);

    const limit = Number(req.query.limit);
    if (limit > 0) list = list.slice(0, limit);

    res.json(list);
  } catch (err) {
    next(err);
  }
});

// Declared before /:id.
router.get('/categories', async (req, res, next) => {
  try {
    res.json(await Workshop.distinct('category'));
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!checkId(req.params.id))
      return badRequest(res, 'Invalid workshop id');

    const w = await Workshop.findById(req.params.id);

    if (!w) return notFound(res, 'Workshop not found');

    res.json(w);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const data = pick(req.body);
    const w = new Workshop(data);

    if (w.date && w.date < startOfToday())
      return badRequest(res, 'date cannot be in the past');

    await w.save();
    res.status(201).json(w);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    if (!checkId(req.params.id))
      return badRequest(res, 'Invalid workshop id');

    const w = await Workshop.findById(req.params.id);
    if (!w) return notFound(res, 'Workshop not found');

    const data = pick(req.body);

    if (data.seats !== undefined && Number(data.seats) < w.booked) {
      return badRequest(
        res,
        `seats cannot be lower than the ${w.booked} seats already booked`
      );
    }

    w.set(data);
    await w.save();
    res.json(w);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    if (!checkId(req.params.id))
      return badRequest(res, 'Invalid workshop id');

    const w = await Workshop.findByIdAndDelete(req.params.id);
    if (!w) return notFound(res, 'Workshop not found');

    await Registration.deleteMany({ workshop: w._id });

    res.json({
      message: 'Workshop deleted',
      id: w._id
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

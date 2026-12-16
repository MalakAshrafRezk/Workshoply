// Registrations / Booking API (Person 3).
const express = require('express');
const Workshop = require('../models/Workshop');
const Registration = require('../models/Registration');
const { requireAuth } = require('../middleware/auth');
const { badRequest, notFound, checkId, text, startOfToday } = require('../utils/helpers');
const { syncWorkshopBooked } = require('../utils/bookings');

const router = express.Router();


router.get('/', requireAuth, async (req, res, next) => {
  try {
    const filter = {};
    const workshop = req.query.workshop;
    const email = text(req.query.email);

    if (workshop !== undefined) {
      if (!checkId(workshop))
        return badRequest(res, 'Invalid workshop id');

      filter.workshop = workshop;
    }

    if (req.user.role === 'admin') {
      if (email) filter.email = email.toLowerCase();
    } else {
      filter.user = req.user._id;
    }

    res.json(
      await Registration.find(filter)
        .populate('workshop')
        .sort({ createdAt: -1 })
    );
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { workshop } = req.body;
    const name = text(req.body.name) || req.user.name;
    const phone = text(req.body.phone);
    const seats = Number(req.body.seats);

    if (!checkId(workshop))
      return badRequest(res, 'A valid workshop id is required');

    if (!Number.isInteger(seats) || seats < 1 || seats > 5) {
      return badRequest(
        res,
        'seats must be a whole number between 1 and 5'
      );
    }

    const w = await Workshop.findById(workshop);
    if (!w) return notFound(res, 'Workshop not found');

    if (w.date < startOfToday())
      return badRequest(res, 'This workshop has already taken place');

    if (await Registration.exists({
      workshop: w._id,
      user: req.user._id
    })) {
      return res.status(409).json({
        error: 'You are already registered for this workshop'
      });
    }

    // Reserve seats atomically.
    const reserved = await Workshop.findOneAndUpdate(
      {
        _id: w._id,
        $expr: {
          $lte: [
            { $add: ['$booked', seats] },
            '$seats'
          ]
        }
      },
      { $inc: { booked: seats } },
      { new: true }
    );

    if (!reserved) {
      return res.status(409).json({
        error: w.seatsLeft
          ? `Only ${w.seatsLeft} seat(s) left for this workshop`
          : 'This workshop is fully booked'
      });
    }

    try {
      const reg = await Registration.create({
        workshop: w._id,
        user: req.user._id,
        name,
        email: req.user.email,
        phone: phone || undefined,
        seats,
        totalPrice: seats * w.price
      });

      res.status(201).json(await reg.populate('workshop'));
    } catch (err) {
      await Workshop.updateOne(
        { _id: w._id },
        { $inc: { booked: -seats } }
      );
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

// Cancel a booking: the owner or an admin.
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    if (!checkId(req.params.id))
      return badRequest(res, 'Invalid registration id');

    const reg = await Registration.findById(req.params.id);
    if (!reg) return notFound(res, 'Registration not found');

    if (
      req.user.role !== 'admin' &&
      reg.user.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        error: 'You can only cancel your own bookings'
      });
    }

    await reg.deleteOne();

    // Recalculate instead of decrementing manually.
    await syncWorkshopBooked(reg.workshop);

    res.json({
      message: 'Registration cancelled',
      id: reg._id
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

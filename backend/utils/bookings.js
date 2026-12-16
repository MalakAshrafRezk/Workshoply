// Booking consistency helpers (Person 3).
const mongoose = require('mongoose');
const Workshop = require('../models/Workshop');
const Registration = require('../models/Registration');

// Recalculate booked seats for one workshop from actual registrations.
async function syncWorkshopBooked(workshopId) {
  const result = await Registration.aggregate([
    { $match: { workshop: new mongoose.Types.ObjectId(workshopId) } },
    { $group: { _id: null, total: { $sum: '$seats' } } }
  ]);

  const booked = result.length ? result[0].total : 0;

  await Workshop.updateOne(
    { _id: workshopId },
    { $set: { booked } }
  );
}

// Recalculate booked seats for all workshops when the server starts.
async function syncAllWorkshopBooked() {
  await Workshop.updateMany({}, { $set: { booked: 0 } });

  const totals = await Registration.aggregate([
    {
      $group: {
        _id: '$workshop',
        total: { $sum: '$seats' }
      }
    }
  ]);

  if (totals.length > 0) {
    await Workshop.bulkWrite(
      totals.map((item) => ({
        updateOne: {
          filter: { _id: item._id },
          update: { $set: { booked: item.total } }
        }
      }))
    );
  }

  console.log('All workshop booking counts synchronized.');
}

module.exports = { syncWorkshopBooked, syncAllWorkshopBooked };

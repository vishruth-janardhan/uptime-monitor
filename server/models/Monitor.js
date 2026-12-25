const mongoose = require('mongoose');

// One result from one automatic check
const checkSchema = new mongoose.Schema(
  {
    checkedAt: { type: Date, default: Date.now },
    ok: { type: Boolean, required: true },
    statusCode: Number,
    responseTime: Number, // milliseconds
    error: String,
  },
  { _id: false }
);

// One period when the website was DOWN
const incidentSchema = new mongoose.Schema(
  {
    startedAt: { type: Date, required: true },
    endedAt: Date, // empty while still down
  },
  { _id: false }
);

const monitorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    url: { type: String, required: true, trim: true, maxlength: 2048 },
    status: { type: String, enum: ['PENDING', 'UP', 'DOWN'], default: 'PENDING' },
    consecutiveFailures: { type: Number, default: 0 },
    totalChecks: { type: Number, default: 0 },
    successfulChecks: { type: Number, default: 0 },
    lastResponseTime: Number,
    lastCheckedAt: Date,
    history: [checkSchema],
    incidents: [incidentSchema],
  },
  { timestamps: true }
);

// A user cannot add the same URL twice
monitorSchema.index({ user: 1, url: 1 }, { unique: true });

module.exports = mongoose.model('Monitor', monitorSchema);
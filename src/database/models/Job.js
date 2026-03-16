const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    source: {
      type: String,
      required: true,
      index: true
    },
    jobHash: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    externalId: {
      type: String,
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    company: {
      type: String,
      required: true,
      trim: true
    },
    location: {
      type: String,
      default: "Unknown"
    },
    experience: {
      type: String,
      default: "Not specified"
    },
    experienceYears: {
      type: Number,
      default: null
    },
    salary: {
      type: String,
      default: "Not disclosed"
    },
    link: {
      type: String,
      required: true
    },
    postedTime: {
      type: String,
      default: "Unknown"
    },
    postedAt: {
      type: Date,
      default: null
    },
    skills: {
      type: [String],
      default: []
    },
    skillMatches: {
      type: [String],
      default: []
    },
    score: {
      type: Number,
      default: 0
    },
    matchIndicator: {
      type: String,
      default: "Low Match"
    },
    firstSeenAt: {
      type: Date,
      default: Date.now
    },
    lastSeenAt: {
      type: Date,
      default: Date.now
    },
    applied: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: ["Saved", "Applied", "Interview", "Rejected", "Offer"],
      default: "Saved",
      index: true
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    recommendedResume: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    emailDigestSentAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

jobSchema.index({ source: 1, externalId: 1 }, { unique: true });
jobSchema.index({ createdAt: -1 });
jobSchema.index({ company: 1, createdAt: -1 });
jobSchema.index({ source: 1, createdAt: -1 });

module.exports = mongoose.model("Job", jobSchema);

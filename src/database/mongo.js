const mongoose = require("mongoose");

const { env } = require("../config/env");

async function connectToDatabase() {
  mongoose.set("strictQuery", true);
  await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 10000
  });
  console.log("Connected to MongoDB");
}

module.exports = {
  connectToDatabase
};

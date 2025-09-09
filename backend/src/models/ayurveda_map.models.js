import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
const AyurvedaMapSchema = new mongoose.Schema({
  code: { type: String, required: true, index: true }, // recipe_code or ingredient_code
  name: String,
  type: { type: String, enum: ["recipe","ingredient"], default: "recipe" },
  ayurveda: {
    rasa: [String],
    virya: String,
    guna: [String],
    doshaImpact: [String]
  },
  suitable_meals: [String], 
  source: String,         // "manual", "derived", etc.
  updatedAt: Date
});
export const AyurvedaMap = mongoose.model("AyurvedaMap", AyurvedaMapSchema);
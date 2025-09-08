import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
const RecipeSchema = new mongoose.Schema({
  recipe_code: { type: String, index: true },
  recipe_name: String,
  nutrients: {
    energy_kcal: Number,
    protein_g: Number,
    carbs_g: Number,
    fat_g: Number,
    fiber_g: Number
  },
//   ingredients: [{
//     ingredient_code: String,
//     ingredient_name: String,
//     quantity: Number,
//     unit: String
//   }],
  ayurveda: {
    rasa: [String],
    virya: String,
    guna: [String],
    doshaImpact: [String]
  },
  suitable_meals: [String], // ["Breakfast","Lunch","Dinner","Snack"]
  meta: { importedFrom: String }
});
export const Recipe = mongoose.model("Recipe", RecipeSchema);
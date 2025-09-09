import mongoose from "mongoose";
const DietChartSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient" },
  dateCreated: Date,
  meals: [{
    slot: String,
    recipe_code: String,
    recipe_name: String,
    nutrients: Object,
    ayurveda: Object,
    notes: String
  }],
  totalNutrients: Object,
  ayurvedaSummary: Object
});
export const DietChart = mongoose.model("DietChart", DietChartSchema);
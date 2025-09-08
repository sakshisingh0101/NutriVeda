import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";
const PatientSchema = new mongoose.Schema({
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true },
  name: { type: String, required: true },
  age: Number,
  password:{
    type:String,
    required:true
  },
  phoneNumber:{
    type:String,
    required:true,
    unique:true
  },
  height_cm: Number,
  weight_kg: Number,
  gender: { type: String, enum: ["Male", "Female", "Other"] },
  dietaryHabits: String,
  bowelMovement: String,
  waterIntake: String,
  mealFrequency: String,
  healthCondition: [String],
  prakriti: [String],            // Ayurvedic constitution
//   caloricNeed: Number,
  createdAt: { type: Date, default: Date.now }
});
PatientSchema.pre("save", async function(next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});
PatientSchema.methods.isPassword = async function(password) {
  return await bcrypt.compare(password, this.password);
};
PatientSchema.methods.generateAccessToken = function() {
  return jwt.sign(
    {
      _id: this._id,
      phoneNumber: this.phoneNumber,
    
    },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: process.env.ACCESS_TOKEN_EXPIRY }
  );
};

PatientSchema.plugin(mongooseAggregatePaginate);



export const Patient = mongoose.model("Patient", PatientSchema);
import mongoose, { mongo } from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";
const doctor_schema=new mongoose.Schema({
  name: { 
    type: String,
     required: true
    },

  email: { 
    type: String,
     required: true, 
     unique: true 
    },
    phoneNumber:{
        type:String,
        required:true,
        unique:true
    },
  password: {
     type: String, 
     required: true
     }, // hashed
  specialization: String,
  hospital: String, // NEW FIELD
  role:{
    type:String
  },
  avtar:{
    type:String
  },
  refreshToken:{
    type:String
  }
//   createdAt: { type: Date, default: Date.now }
},{timestamps:true})
doctor_schema.pre("save", async function(next) {
  if (!this.isModified("password")) return next;
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

doctor_schema.methods.isPassword = async function(password) {
  return await bcrypt.compare(password, this.password);
};

doctor_schema.methods.generateAccessToken = function() {
  return jwt.sign(
    {
      _id: this._id,
      email: this.email,
      phoneNumber:this.phoneNumber
    
    },
    process.env.ACCESS_TOKEN_SECRET_DOCTOR,
    { expiresIn: process.env.ACCESS_TOKEN_EXPIRY_DOCTOR }
  );
};

doctor_schema.methods.generateRefreshToken = function() {
  return jwt.sign(
    {
      _id: this._id,
      email: this.email,
      phoneNumber:this.phoneNumber
      
    },
    process.env.REFRESH_TOKEN_SECRET_DOCTOR,
    { expiresIn: process.env.REFRESH_TOKEN_EXPIRY_DOCTOR }
  );
};
doctor_schema.plugin(mongooseAggregatePaginate);
export const Doctor=mongoose.model("Doctor",doctor_schema);

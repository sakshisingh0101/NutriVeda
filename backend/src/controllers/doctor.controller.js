import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Report } from "../models/issue_report_model.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { Doctor } from "../models/doctor.models.js";
import { Patient } from "../models/patient.models.js";

const registerUser = asyncHandler(async(req,res)=>{
    // username email password name role fields check 
    const {name,email,phoneNumber,password,role} = req.body ;
    if([name,email,phoneNumber,password,role].some((fields)=>fields?.trim()===""))
    {
        throw new ApiError(400,"All the fields are required");
    }
     if(email===""&&phoneNumber==="")
    {
         throw new ApiError(401,"User must enter email or phone number")
    }
    
    if (phoneNumber.length !== 10) {
    throw new ApiError(401,"Invalid phone number : must be of 10 digit")
    }
    
    if(email&&!email.includes('@'))
    {
      throw new ApiError(400,"Invalid email");
    }
    
    const existeduser = await Doctor.findOne({
       $or:[ {email}]
    })
    if(existeduser)
    {
        throw new ApiError(401,"Doctor already registered")
    }
    const user = await Doctor.create({
        name,
        
        email:email?.trim()==="" ? "": email,
        password,
        role,
        phoneNumber: phoneNumber? phoneNumber : ""
    })
    const {accessToken,refreshToken}= generateTokens(user._id)
    const finaluser = await Doctor.findById(user._id).select(
        "-password -refreshToken"
    )
    if(!finaluser)
    {
        throw new ApiError(400,"User creation failed")
    }
    const option={
        httpOnly:true,
        secure:process.env.NODE_ENV==='production',
        sameSite:'None'
    }
    return res
    .status(200)
    .cookie("accessToken",accessToken,option)
    .cookie("refreshToken",refreshToken.option)
    .json(new ApiResponse(200,"Successfully registerd",{
        finaluser
    }))

})
const loginUser = asyncHandler(async(req,res)=>{
    console.log("BODY ===>", req.body);

    const {email,password}= req.body
    if([email,password].some((field)=>field?.trim()==="")){
        throw new ApiError(401,"All the fields are required")
    }
    const existeduser = await Doctor.findOne({
        $or:[{email}]
    })
    if(!existeduser)
    {
        throw new ApiError(400,"User does not exist");
    }

   const passwordCorrect=await (existeduser).isPassword(password);
   if(!passwordCorrect)
   {
    throw new ApiError(401,"Password is incorrect ")
   }
   const options={
    httpOnly:true,
    secure:process.env.NODE_ENV==='production',
    sameSite:'None'
   }
   const {accessToken,refreshToken}= await generateTokens(existeduser._id);
   
   const user=await Doctor.findById(existeduser._id).select("-password -refreshToken")
   return res.status(200)
   .cookie("accessToken",accessToken,options)
   .cookie("refreshToken",refreshToken,options)
   .json(new ApiResponse(200,"Successfully Login",{
    data:user,refreshToken,accessToken
   }));
   

})

const createPatient = asyncHandler(async(req,res,next)=>{
    const {
    name,
    age,
    password,
    phoneNumber,
    height_cm,
    weight_kg,
    gender,
    dietaryHabits,
    bowelMovement,
    waterIntake,
    mealFrequency,
    healthCondition,
    prakriti
  } = req.body;

  if ([name, phoneNumber, password].some(f => !f || f.trim() === "")) {
    throw new ApiError(400, "Name, phone number, and password are required");
  }

  if (phoneNumber.length !== 10) {
    throw new ApiError(400, "Invalid phone number: must be 10 digits");
  }

  // Check if phone number already exists
  const existingPatient = await Patient.findOne({ phoneNumber });
  if (existingPatient) {
    throw new ApiError(400, "Phone number already registered");
  }

  const patient = await Patient.create({
    doctorId: req.user._id,
    name,
    age,
    password,
    phoneNumber,
    height_cm,
    weight_kg,
    gender,
    dietaryHabits,
    bowelMovement,
    waterIntake,
    mealFrequency,
    healthCondition,
    prakriti
  }).select(" - password");

  if (!patient) {
    throw new ApiError(500, "Patient creation failed");
  }

//   const patientData = patient.toObject();
//   delete patientData.password;

  return res
    .status(201)
    .json(new ApiResponse(201, "Patient created successfully", { patient: patient }));
})

const getPatientById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const patient = await Patient.findOne({ _id: id, doctorId: req.user._id }).select("-password");

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  return res.status(200).json(new ApiResponse(200, "Patient retrieved successfully", { patient }));
});
export const getPatients = asyncHandler(async (req, res) => {
  const patients = await Patient.aggregate([
    { $match: { doctorId: req.user._id } }, // filter by doctor
    { $project: { password: 0 } }, // exclude password
    { $sort: { createdAt: -1 } } // optional: newest first
  ]);

  return res.status(200).json(new ApiResponse(200, "Patients retrieved successfully", { patients }));
});

export {registerUser,loginUser,createPatient,getPatientById,getPatients}



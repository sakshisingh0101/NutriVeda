import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { Doctor } from "../models/doctor.models.js";
import { Patient } from "../models/patient.models.js";
import { DietChart } from "../models/diet_chart.models.js";
import { Recipe } from "../models/receipe.models.js";
import jwt from "jsonwebtoken";

import mongoose from "mongoose";

const generateTokens=async(userId)=>{
  const user = await Doctor.findById(userId);
  const accessToken =  user.generateAccessToken();
  const refreshToken= user.generateRefreshToken();
  user.refreshToken= refreshToken;
  await user.save({validateBeforeSave:false})
  return {accessToken,refreshToken};

}
const registerDoctor = asyncHandler(async(req,res)=>{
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
       $or:[ {phoneNumber},{email}]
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
    const {accessToken,refreshToken}= await generateTokens(user._id)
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
    
console.log("ISSUED REFRESH TOKEN", refreshToken);

    return res
    .status(200)
    .cookie("accessToken",accessToken,option)
    .cookie("refreshToken",refreshToken,option)
    .json(new ApiResponse(200,"Successfully registerd",{
        finaluser
    }))

})
const loginDoctor= asyncHandler(async(req,res)=>{
    console.log("BODY ===>", req.body);

    const {email,password,phoneNumber}= req.body
    if([email,password,phoneNumber].some((field)=>field?.trim()==="")){
        throw new ApiError(401,"All the fields are required")
    }
    const existeduser = await Doctor.findOne({
        $or:[{phoneNumber},{email}]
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
const logoutDoctor=asyncHandler(async(req,res)=>{
    // cookie remove refreshToken update
   const user= await Doctor.findByIdAndUpdate(req.user._id,
        {
        $set:{
            refreshToken:undefined
        }
       
        },
        {
            new : true
        }
).select("-password -refreshToken")


res.status(200)
.clearCookie("accessToken")
.clearCookie("refreshToken")
.json(
    new ApiResponse(200,"Logged Out Successfully",{
        data:user
    })
)
})
// const logoutDoctor = asyncHandler(async (req, res) => {
//   const refreshToken = req.cookies?.refreshToken;
//   if (!refreshToken) throw new ApiError(401, "No refresh token provided");
//  console.log(refreshToken)
//   let decoded;
//   try {
//     decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET_DOCTOR);
//   } catch (err) {
//     throw new ApiError(401, "Invalid or expired refresh token");
//   }
//  console.log(decoded)
//   const user = await Doctor.findByIdAndUpdate(
//     decoded._id,
//     { $set: { refreshToken: undefined } },
//     { new: true }
//   ).select("-password -refreshToken");
  

//   res
//     .status(200)
//     .clearCookie("accessToken")
//     .clearCookie("refreshToken")
//     .json(new ApiResponse(200,"Successfully logout ", user));
// });

// import asyncHandler from "../utils/asyncHandler.js";
// import { Patient } from "../models/patient.models.js";
// import { ApiError } from "../utils/ApiError.js";
// import { ApiResponse } from "../utils/ApiResponse.js";

const refreshAccessTokenDoctor=asyncHandler(async(req,res)=>{
   try {
     const Token=req.cookies?.refreshToken || req.body.refreshToken
     if (!Token) {
        throw new ApiError(401, "Refresh token not provided");
      }
      
     const decodedInfo= jwt.verify(Token,process.env.REFRESH_TOKEN_SECRET_DOCTOR)
     const user=await Doctor.findById(decodedInfo._id)
     if(!user)
     {
         throw new ApiError(401," Invalid token : user does not match ")
 
     }
     if(user.refreshToken!==Token)  //equal check 
     {   throw new ApiError(401," Invalid refresh Token")
 
 
     }
 
 
 
     const {accessToken,refreshToken}=await generateTokens(user._id);
     const option={
         httpOnly:true,
         server:false
     }
     const newUser=await Doctor.findByIdAndUpdate(user._id,
         {
         $set: {
             refreshToken:refreshToken
         }
         },
        {
            new: true
        }
 ).select("-password -refreshToken")
     res.status(200)
   
     .cookie("accessToken",accessToken,option)
     .cookie("refreshToken",refreshToken,option)
     .json(
         new ApiResponse(200,"Refresh Aceess Token successfully",{
             data: newUser,refreshToken,accessToken
             
         })
     )
   } catch (error) {
    throw new ApiError(401,error?.message|| "Invalid refresh token 66");
   }
})



function calculateCalories({ gender, age, height_cm, weight_kg }) {
  if (!height_cm || !weight_kg || !age || !gender) return null;

  let bmr;
  if (gender === "Male") {
    bmr = 10 * weight_kg + 6.25 * height_cm - 5 * age + 5;
  } else if (gender === "Female") {
    bmr = 10 * weight_kg + 6.25 * height_cm - 5 * age - 161;
  } else {
    // fallback for "Other"
    bmr = 10 * weight_kg + 6.25 * height_cm - 5 * age;
  }

  // light activity multiplier
  const calories = Math.round(bmr * 1.3);
  return calories;
}

const createPatient = asyncHandler(async (req, res, next) => {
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

  // calculate calories
  const caloricNeed = calculateCalories({ gender, age, height_cm, weight_kg });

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
    prakriti,
    caloricNeed
  });

  if (!patient) {
    throw new ApiError(500, "Patient creation failed");
  }

  return res
    .status(201)
    .json(new ApiResponse(201, "Patient created successfully", { patient }));
});


// const getPatientById = asyncHandler(async (req, res) => {
//   const { id } = req.params;
//   const patient = await Patient.findOne({ _id: id, doctorId: req.user._id }).select("-password");

//   if (!patient) {
//     throw new ApiError(404, "Patient not found");
//   }

//   return res.status(200).json(new ApiResponse(200, "Patient retrieved successfully", { patient }));
// });




const getPatientById = asyncHandler(async (req, res) => {
  const {patientId } = req.params;
  console.log("Patient ID:", patientId);
console.log("Doctor ID:", req.user?._id);


  // Validate ObjectId
  if (!mongoose.Types.ObjectId.isValid(patientId)) {
    throw new ApiError(400, "Invalid patient ID");
  }

  // Ensure doctorId type matches DB type
  const patient = await Patient.findOne({
    _id: patientId,
    doctorId: new mongoose.Types.ObjectId(req.user._id)
  }).select("-password");

  if (!patient) {
    // Check if patient exists but belongs to another doctor
    const exists = await Patient.findById(patientId);
    if (exists) {
      throw new ApiError(403, "Patient exists but does not belong to this doctor");
    }
    throw new ApiError(404, "Patient not found");
  }

  return res.status(200).json(
    new ApiResponse(200, "Patient retrieved successfully", { patient })
  );
});



const getPatientByDetails = asyncHandler(async (req, res) => {
  const { name, age, phoneNumber} = req.body; // details entered by doctor

  if (!name && !age && !phoneNumber) {
    throw new ApiError(400, "At least one detail must be provided");
  }

  // Build dynamic query
  const query = { doctorId: req.user._id }; // only fetch patients of this doctor
  if (name) query.name = name;
  if (age) query.age = age;
  if (phoneNumber) query.phoneNumber = phoneNumber;

  const patient = await Patient.findOne(query).select("-password");

  if (!patient) {
    throw new ApiError(404, "Patient not found with the given details");
  }

  return res.status(200).json(
    new ApiResponse(200, "Patient fetched successfully", { patient })
  );
});
const getPatients = asyncHandler(async (req, res) => {
  const patients = await Patient.aggregate([
    { $match: { doctorId: req.user._id } }, // filter by doctor
    { $project: { password: 0 } }, // exclude password
    { $sort: { createdAt: -1 } } // optional: newest first
  ]);

  return res.status(200).json(new ApiResponse(200, "Patients retrieved successfully", { patients }));
});



// helper: pick random item
function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// helper: aggregate nutrients
function addNutrients(total, nutrients) {
  for (const key in nutrients) {
    total[key] = (total[key] || 0) + (nutrients[key] || 0);
  }
  return total;
}

// helper: aggregate ayurveda tags
function addAyurveda(summary, ayurveda) {
  if (!ayurveda) return summary;

  if (ayurveda.rasa) {
    summary.rasa.push(...ayurveda.rasa);
  }
  if (ayurveda.guna) {
    summary.guna.push(...ayurveda.guna);
  }
  if (ayurveda.doshaImpact) {
    summary.doshaImpact.push(...ayurveda.doshaImpact);
  }
  return summary;
}

 const generateDietChart = asyncHandler(async (req, res) => {
  const { patientId } = req.params;

  const patient = await Patient.findById(patientId);
  if (!patient) throw new ApiError(404, "Patient not found");

  // fetch all recipes with Ayurveda tags
  const recipes = await Recipe.find({ "ayurveda.rasa.0": { $exists: true } });

  if (!recipes || recipes.length === 0) {
    throw new ApiError(404, "No Ayurvedic recipes found");
  }

  // group by suitable meal
  const grouped = { Breakfast: [], Lunch: [], Dinner: [], Snack: [] };
  recipes.forEach(r => {
    (r.suitable_meals || []).forEach(meal => {
      if (grouped[meal]) grouped[meal].push(r);
    });
  });

  // build 7-day diet
  const diet = [];
  let totalNutrients = {};
  let ayurvedaSummary = { rasa: [], guna: [], doshaImpact: [] };

  for (let day = 1; day <= 7; day++) {
    ["Breakfast", "Lunch", "Dinner"].forEach(slot => {
      const pool = grouped[slot]?.length ? grouped[slot] : recipes;
      const recipe = pickRandom(pool);

      diet.push({
        slot: `${slot} - Day ${day}`,
        recipe_code: recipe.recipe_code,
        recipe_name: recipe.recipe_name,
        nutrients: recipe.nutrients,
        ayurveda: recipe.ayurveda,
        notes: `Selected for ${slot}`
      });

      totalNutrients = addNutrients(totalNutrients, recipe.nutrients);
      ayurvedaSummary = addAyurveda(ayurvedaSummary, recipe.ayurveda);
    });

    // optional Snack slot
    if (grouped.Snack.length) {
      const recipe = pickRandom(grouped.Snack);
      diet.push({
        slot: `Snack - Day ${day}`,
        recipe_code: recipe.recipe_code,
        recipe_name: recipe.recipe_name,
        nutrients: recipe.nutrients,
        ayurveda: recipe.ayurveda,
        notes: "Selected for Snack"
      });

      totalNutrients = addNutrients(totalNutrients, recipe.nutrients);
      ayurvedaSummary = addAyurveda(ayurvedaSummary, recipe.ayurveda);
    }
  }

  const chart = await DietChart.create({
    patientId,
    dateCreated: new Date(),
    meals: diet,
    totalNutrients,
    ayurvedaSummary
  });

  return res
    .status(201)
    .json(new ApiResponse(201, "Diet chart generated", { chart }));
});

export {registerDoctor,refreshAccessTokenDoctor,loginDoctor,createPatient,getPatientById,getPatients,generateDietChart,logoutDoctor,getPatientByDetails}




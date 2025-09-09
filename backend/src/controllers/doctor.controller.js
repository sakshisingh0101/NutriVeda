import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Report } from "../models/issue_report_model.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { Doctor } from "../models/doctor.models.js";
import { Patient } from "../models/patient.models.js";
import { DietChart } from "../models/dietchart.models.js";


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

import asyncHandler from "../utils/asyncHandler.js";
import { Patient } from "../models/patient.models.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";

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

export const createPatient = asyncHandler(async (req, res, next) => {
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

export {registerUser,loginUser,createPatient,getPatientById,getPatients,generateDietChart}



// importRecipes.js
import xlsx from "xlsx";
import mongoose from "mongoose";
import dotenv from "dotenv";

import dbconnect from "./db/index.js";
import { Recipe } from "./models/receipe.models.js";

dotenv.config({ path: "./.env" });

// Path to your Excel file
const EXCEL_FILE_PATH = "C:/Users/Admin/Desktop/SIH_PROJECT_BACKEND/backend/src/receipedata/INDB.xlsx";

const importRecipes = async () => {
  try {
    // 1️⃣ Connect to DB
    await dbconnect();

    // 2️⃣ Read Excel
    const workbook = xlsx.readFile(EXCEL_FILE_PATH);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawData = xlsx.utils.sheet_to_json(sheet);

    // 3️⃣ Map Excel rows to Recipe documents
    const recipes = rawData.map(row => ({
      recipe_code:row["food_code"],
      recipe_name: row["food_name"],
      nutrients: {
        energy_kcal: row["energy_kcal"] || 0,
        protein_g: row["protein_g"] || 0,
        carbs_g: row["carbs_g"] || 0,
        fat_g: row["fat_g"] || 0,
        fiber_g: row["fiber_g"] || 0
      },
      ayurveda: {},          // empty now; merge later
      suitable_meals: [],    // can fill later
      meta: { importedFrom: "INDB Excel" }
    }));

    // 4️⃣ Insert into DB
    await Recipe.insertMany(recipes);
    console.log(`✅ Successfully imported ${recipes.length} recipes.`);

    process.exit(0); // end script
  } catch (error) {
    console.error("❌ Error importing recipes:", error);
    process.exit(1);
  }
};

// Run the script
importRecipes();

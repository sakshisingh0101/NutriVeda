import fs from "fs";
import mongoose from "mongoose";
import dotenv from "dotenv";
import dbconnect from "./db/index.js";
import { AyurvedaMap } from "./models/ayurveda_map.models.js";

dotenv.config();

const importAyurveda = async () => {
  try {
    await dbconnect();

    const data = JSON.parse(
  fs.readFileSync("C:/Users/Admin/Desktop/SIH_PROJECT_BACKEND/backend/src/receipedata/ayurveda_recipe_mapping.json", "utf-8")
);

    await AyurvedaMap.deleteMany({});
    await AyurvedaMap.insertMany(data);

    console.log("✅ Ayurveda mapping imported successfully!");
    process.exit(0);
  } catch (err) {
    console.error("❌ Error importing Ayurveda mapping:", err);
    process.exit(1);
  }
};

importAyurveda();

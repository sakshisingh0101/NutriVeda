// import mongoose from "mongoose";
// import dotenv from "dotenv";
// import dbconnect from "./db/index.js";
// import { Recipe } from "./models/receipe.models.js";
// import { AyurvedaMap } from "./models/ayurveda_map.models.js";

// dotenv.config();

// const mergeAyurveda = async () => {
//   try {
//     await dbconnect();

//     // fetch all mappings
//     const mappings = await AyurvedaMap.find();

//     let updatedCount = 0;

//     for (const map of mappings) {
//       const res = await Recipe.updateOne(
//         { recipe_code: map.code }, // match by recipe_code
//         {
//           $set: {
//             ayurveda: {
//               rasa: map.ayurveda?.rasa || [],
//               virya: map.ayurveda?.virya || "",
//               guna: map.ayurveda?.guna || [],
//               doshaImpact: map.ayurveda?.doshaImpact || []
//             }

//           }
//         }
//       );
//       if (res.modifiedCount > 0) updatedCount++;
//     }

//     console.log(`✅ Ayurveda tags merged into ${updatedCount} recipes.`);
//     process.exit(0);
//   } catch (err) {
//     console.error("❌ Merge error:", err);
//     process.exit(1);
//   }
// };

// mergeAyurveda();


import mongoose from "mongoose";
import dotenv from "dotenv";
import dbconnect from "./db/index.js";
import { Recipe } from "./models/receipe.models.js";
import { AyurvedaMap } from "./models/ayurveda_map.models.js";

dotenv.config();

const mergeAyurveda = async () => {
  try {
    await dbconnect();

    const mappings = await AyurvedaMap.find();

    let updatedCount = 0;

    for (const map of mappings) {
      const updateData = {
        ayurveda: {
          rasa: map.ayurveda?.rasa || [],
          virya: map.ayurveda?.virya || "",
          guna: map.ayurveda?.guna || [],
          doshaImpact: map.ayurveda?.doshaImpact || []
        }
      };

      // Add suitable_meals if present in mapping
      if (map.suitable_meals && map.suitable_meals.length > 0) {
        updateData.suitable_meals = map.suitable_meals;
      }

      const res = await Recipe.updateOne(
        { recipe_code: map.code },
        { $set: updateData }
      );

      if (res.modifiedCount > 0) updatedCount++;
    }

    console.log(`✅ Ayurveda + suitable_meals merged into ${updatedCount} recipes.`);
    process.exit(0);
  } catch (err) {
    console.error("❌ Merge error:", err);
    process.exit(1);
  }
};

mergeAyurveda();

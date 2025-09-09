import { Router } from "express";
import { upload } from "../middleware/multer.middleware.js";
import { verifyjwt } from "../middleware/auth.middleware.js";
import { createPatient, generateDietChart, getPatientByDetails, getPatientById, getPatients, loginDoctor, logoutDoctor, refreshAccessTokenDoctor, registerDoctor } from "../controllers/doctor.controller.js";

const doctorRouter=Router();

doctorRouter.route("/register").post(registerDoctor)
doctorRouter.route("/login").post(loginDoctor)
doctorRouter.route("/logout").post(verifyjwt,logoutDoctor)
doctorRouter.route("/createPatient").post(verifyjwt,createPatient)
doctorRouter.route("/getPatientById/:patientId").get(verifyjwt,getPatientById)
doctorRouter.route("/getAllPatient").get(verifyjwt,getPatients)
doctorRouter.route("/generateDietChart/:patientId").post(verifyjwt,generateDietChart)
doctorRouter.route("/getPatientByDetails").get(verifyjwt,getPatientByDetails)
doctorRouter.route("/refreshAccessTokenDoctor").post(verifyjwt,refreshAccessTokenDoctor)
export default doctorRouter;
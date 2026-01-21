import type { Express, Request, Response } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertLeadSchema } from "@shared/schema";
import multer from "multer";
import path from "path";
import { promises as fs } from "fs";

// Setup multer for file uploads
const upload = multer({
  storage: multer.diskStorage({
    destination: async (_req, _file, cb) => {
      const uploadDir = path.join(process.cwd(), "uploads");
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    },
    filename: (_req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, uniqueSuffix + "-" + file.originalname);
    },
  }),
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Submit lead
  app.post(
    "/api/leads",
    upload.fields([
      { name: "usage_info", maxCount: 10 },
      { name: "discount_proof", maxCount: 10 },
    ]),
    async (req: Request, res: Response) => {
      try {
        // Parse the form data
        const formData = req.body;
        const files = req.files as {
          [fieldname: string]: Express.Multer.File[];
        };

        // Collect file paths
        const usageInfoFiles = files.usage_info?.map((f) => f.filename) || [];
        const discountProofFiles =
          files.discount_proof?.map((f) => f.filename) || [];

        // Prepare lead data
        const leadData = {
          firstName: formData.first_name,
          lastName: formData.last_name,
          phone: formData.phone,
          email: formData.email,
          address: formData.address,
          addressLat: formData.address_lat,
          addressLng: formData.address_lng,
          energyConsultant: formData.energy_consultant,
          consultantPhone: formData.consultant_phone,
          consultantEmail: formData.consultant_email,
          utilityProvider: formData.utility_provider,
          rateType: formData.rate_type,
          averageBill: formData.average_bill,
          systemAddon: formData.system_addon,
          systemRemoval: formData.system_removal,
          usageInfoFiles,
          discountType: formData.discount_type,
          discountProofFiles,
          proposalNotes: formData.proposal_notes,
        };

        // Validate with Zod
        const validatedData = insertLeadSchema.parse(leadData);

        // Save to database
        const lead = await storage.createLead(validatedData);

        res.json({ success: true, lead });
      } catch (error) {
        console.error("Error submitting lead:", error);
        res.status(400).json({
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }
  );

  // Get all leads
  app.get("/api/leads", async (_req: Request, res: Response) => {
    try {
      const leads = await storage.getAllLeads();
      res.json({ success: true, leads });
    } catch (error) {
      console.error("Error fetching leads:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Get single lead
  app.get("/api/leads/:id", async (req: Request, res: Response) => {
    try {
      const lead = await storage.getLead(req.params.id);
      if (!lead) {
        return res
          .status(404)
          .json({ success: false, error: "Lead not found" });
      }
      res.json({ success: true, lead });
    } catch (error) {
      console.error("Error fetching lead:", error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Serve uploaded files
  app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

  return httpServer;
}

import { Router, Request , Response } from "express";
import { runCodingTask , getProjectFiles } from "../brain/orchestrator";

export const router = Router();

/**
 * Slice 1: POST /api/send-message
 * Receives { prompt }, runs the coding task in a Docker sandbox,
 * saves files to Neon, destroys sandbox, and returns the result.
 */
router.post("/api/send-message"  , async (req:Request , res: Response) => {
    
    try {
        
        const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim(): "";

        if(!prompt){
            res.status(400).json({ error: "Missing required field: prompt"});
            return;
        }

        const result = await runCodingTask(prompt);
        res.status(200).json(result);
    } catch (error) {
        
        const message = error instanceof Error ? error.message : String(error);
        res.status(500).json({ error: message });
    }
});


/**
 * Slice 2: GET /api/projects/:projectId/files
 * Fetches the project manifest from Postgres and downloads files from Object Storage.
 */
router.get("/api/projects/:projectId/files", async (req: Request, res: Response) => {
  try {
    const projectId = req.params.projectId;

    if (typeof projectId !== "string") {
      res.status(400).json({ error: "Invalid projectId" });
      return;
    }

    const files = await getProjectFiles(projectId);
    res.status(200).json({ projectId, files });
  } catch (error) {
    
    const message = error instanceof Error ? error.message : String(error);
    res.status(404).json({ error: message });
  }
});
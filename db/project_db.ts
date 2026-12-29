import { Pool } from "pg";

const pool = new Pool({
    connectionString: process.env.DATABSE_URL,
});

export interface ProjectRecord {
    id: string,
    prompt: string,
    final_response: string | null,
    status: "completed" | "running" | "failed",
    file_manifest: string[],
    created_at?: Date;
}

/**
 * PUBLIC: Saves or updates a project's metadata in Neon PostgreSQL.
 */

export async function saveProject(project:ProjectRecord): Promise<void> {
    
    const query = `
    INSERT INTO projects (id, prompt, final_response, status, file_manifest)
    VALUES ($1, $2, $3, $4, $5::jsonb)
    ON CONFLICT (id) DO UPDATE SET
      final_response = EXCLUDED.final_response,
      status = EXCLUDED.status,
      file_manifest = EXCLUDED.file_manifest;
  `;

  await pool.query(query ,[

    project.id,
    project.prompt,
    project.final_response,
    project.status,
    JSON.stringify(project.file_manifest),
  ]);
}

/**
 * PUBLIC: Fetches a single project's metadata by its UUID.
 */

export async function getProject(projectId:string): Promise<ProjectRecord | null> {
    
    const result = await pool.query(
    `SELECT id, prompt, final_response, status, file_manifest, created_at
     FROM projects
     WHERE id = $1`,
    [projectId]
    );

    if(result.rows.length == 0){
        return null;
    }

    return result.rows[0] as ProjectRecord;
}
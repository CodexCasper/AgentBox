import {
    S3Client,
    PutObjectCommand,
    GetObjectCommand
} from "@aws-sdk/client-s3";

const s3 = new S3Client({
    region: process.env.S3_REGION ?? "us-east-1" ,
    endpoint: process.env.S3_ENDPOINT,
    credentials:{
        accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "" ,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
    },
    forcePathStyle: true,
});

const BUCKET_NAME = process.env.S3_BUCKET_NAME ?? "agentbox-files";



function _buildObjectKey(projectId: string , filePath: string): string {

    const cleanPath = filePath.replace(/^\/+/ , "");
    return `projects/${projectId}/${cleanPath}`;
}


export async function uploadFile(
    projectId: string,
    filePath: string,
    content: string
): Promise<string> {

    const key = _buildObjectKey(projectId , filePath);

    await s3.send(
        new PutObjectCommand({
            Bucket: BUCKET_NAME,
            Key: key,
            Body: content,
            ContentType: "text/plain; charset=utf-8",
        })
    );

    return key;
}

export async function downloadFile(
    projectId: string,
    filePath: string
): Promise<string> {

    const key = _buildObjectKey(projectId , filePath);
    
    const response = 
        await s3.send(
            new GetObjectCommand({
                Bucket:BUCKET_NAME,
                Key: key,
            })
        );

        if (!response.Body) {
          throw new Error(`File not found in bucket: ${key}`);
        }

       return await response.Body.transformToString("utf-8");
}
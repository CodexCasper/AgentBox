import express from "express";

import { router } from "./controller/routes";

const app = express();
const PORT = Number(process.env.PORT ?? 3000);

app.use(express.json());

app.use(router);

app.listen(PORT , () => {
    console.log(`AgentBox server is running at http://localhost:${PORT}`);
});
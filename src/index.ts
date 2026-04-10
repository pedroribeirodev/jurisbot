import { GoogleGenAI } from "@google/genai";
import "dotenv/config";
import { chunkDocuments } from "./chunker";
import {
  clearChunks,
  disconnect,
  insertChunk,
  searchSimilar,
  setupDatabase,
} from "./db";
import { generateEmbedding, generateEmbeddings } from "./embeddings";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

const command = process.argv[2];
const value = process.argv[3];

async function indexar(filePath: string): Promise<void> {
  console.log(`Indexando bulas de ${filePath}...\n`);

  await setupDatabase();
  await clearChunks();

  const chunks = chunkDocuments(filePath);
  console.log(`${chunks.length} chunks encontrados.\n`);

  const texts = chunks.map((c) => c.text);
  console.log("Gerando embeddings...");
  const embeddings = await generateEmbeddings(texts);
  console.log("Embeddings gerados.\n");

  console.log("Salvando no banco...");
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i]!;
    const embedding = embeddings[i]!;
    await insertChunk(chunk.text, chunk.source, chunk.section, embedding);
  }

  console.log(`${chunks.length} chunks indexados com sucesso.`);
  await disconnect();
}

async function buscar(query: string): Promise<void> {
  console.log(`Pergunta: "${query}"\n`);

  await setupDatabase();

  // 1. Busca os chunks mais relevantes (Retrieval)
  const queryEmbedding = await generateEmbedding(query);
  const results = await searchSimilar(queryEmbedding, 5);

  // 2. Filtra por threshold (guardrail)
  const relevant = results.filter((r) => r.score > 0.55);

  if (relevant.length === 0) {
    console.log(
      "Não encontrei informação relevante nas bulas sobre essa pergunta.",
    );
    console.log("Consulte um farmacêutico ou médico.");
    await disconnect();
    return;
  }

  // 3. Monta o contexto com os chunks encontrados (Augmented)
  const context = relevant
    .map((r) => `[${r.source} - ${r.section}]\n${r.text}`)
    .join("\n\n");

  // 4. Envia pro LLM gerar a resposta (Generation)
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Você é um assistente farmacêutico. Responda a pergunta do usuário usando APENAS as informações das bulas abaixo. Use linguagem simples que qualquer pessoa entenda. Se a informação não estiver nas bulas, diga que não encontrou. Sempre termine lembrando que o usuário deve consultar um médico ou farmacêutico.

BULAS ENCONTRADAS:
${context}

PERGUNTA DO USUÁRIO:
${query}`,
  });

  console.log("Resposta:\n");
  console.log(response.text);

  // Mostra as fontes usadas
  console.log("\n--- Fontes ---");
  for (const r of relevant) {
    console.log(`[${(r.score * 100).toFixed(1)}%] ${r.source} — ${r.section}`);
  }

  await disconnect();
}

// CLI
if (command === "--index" && value) {
  indexar(value);
} else if (command === "--query" && value) {
  buscar(value);
} else {
  console.log("Uso:");
  console.log("  npx ts-node src/index.ts --index ./bulas.txt");
  console.log(
    '  npx ts-node src/index.ts --query "posso tomar dipirona com amoxicilina?"',
  );
}

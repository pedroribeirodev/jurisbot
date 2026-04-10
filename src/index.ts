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

const command = process.argv[2];
const value = process.argv[3];

async function indexar(folder: string): Promise<void> {
  console.log(`Indexando documentos de ${folder}...\n`);

  await setupDatabase();
  await clearChunks();

  const chunks = chunkDocuments(folder);
  console.log(`${chunks.length} chunks encontrados.\n`);

  // Gera todos os embeddings de uma vez (mais barato e rápido)
  const texts = chunks.map((c) => c.text);
  console.log("Gerando embeddings via Gemini...");
  const embeddings = await generateEmbeddings(texts);
  console.log("Embeddings gerados.\n");

  // Salva cada chunk com seu embedding no pgvector
  console.log("Salvando no banco...");
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i]!;
    const embedding = embeddings[i]!;
    await insertChunk(chunk.text, chunk.source, chunk.article, embedding);
  }

  console.log(`${chunks.length} chunks indexados com sucesso.`);
  await disconnect();
}

async function buscar(query: string): Promise<void> {
  console.log(`Buscando: "${query}"\n`);

  await setupDatabase();

  // Transforma a pergunta em embedding
  const queryEmbedding = await generateEmbedding(query);

  // Busca os 5 chunks mais similares no pgvector
  const results = await searchSimilar(queryEmbedding, 5);

  if (results.length === 0) {
    console.log("Nenhum resultado encontrado.");
  } else {
    for (const result of results) {
      const score = (result.score * 100).toFixed(1);
      console.log(`[${score}% similar] ${result.source} — ${result.article}`);
      console.log(result.text);
      console.log("---\n");
    }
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
  console.log("  npx ts-node src/index.ts --index ./legislacao");
  console.log(
    '  npx ts-node src/index.ts --query "onde não pode ter comércio ambulante?"',
  );
}

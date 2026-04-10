import { chunkDocuments } from "./chunker";

const chunks = chunkDocuments("./legislacao");
console.log(`Total de chunks: ${chunks.length}\n`);

for (const chunk of chunks.slice(0, 3)) {
  console.log(`[${chunk.source}] ${chunk.article}`);
  console.log(chunk.text.substring(0, 100) + "...\n");
}

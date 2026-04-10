import fs from "fs";
import path from "path";

export interface Chunk {
  text: string;
  source: string;
  article: string;
}

export function chunkDocuments(folder: string): Chunk[] {
  const chunks: Chunk[] = [];
  const files = fs
    .readdirSync(folder)
    .filter((f: string) => f.endsWith(".txt"));

  for (const file of files) {
    const content = fs.readFileSync(path.join(folder, file), "utf-8");
    const lines = content.split("\n");

    const header = lines[0] ?? file;

    const fullText = content;
    const articles = fullText.split(/(?=Art\.\s*\d)/);

    for (const article of articles) {
      const trimmed = article.trim();
      if (!trimmed || !trimmed.startsWith("Art.")) continue;

      const match = trimmed.match(/^Art\.\s*\d+[º°]?/);
      const articleId = match ? match[0] : "Art. ?";

      chunks.push({
        text: trimmed,
        source: header,
        article: articleId,
      });
    }
  }

  return chunks;
}

import fs from "fs";

export interface Chunk {
  text: string;
  source: string;
  section: string;
}

export function chunkDocuments(filePath: string): Chunk[] {
  const chunks: Chunk[] = [];
  const content = fs.readFileSync(filePath, "utf-8");

  // Separa cada bula pelo ---
  const bulas = content.split(/\n---\n/).filter((b) => b.trim());

  for (const bula of bulas) {
    const lines = bula.trim().split("\n");

    // Primeira linha é o nome da bula (ex: "BULA: DIPIRONA SÓDICA 500mg")
    const header = lines[0] ?? "Bula desconhecida";

    // Divide por seção (INDICAÇÕES, CONTRAINDICAÇÕES, etc.)
    const sections = bula.split(/\n(?=[A-ZÇÃÕÉ]{3,})/).filter((s) => s.trim());

    for (const section of sections) {
      const trimmed = section.trim();
      if (!trimmed || trimmed.startsWith("BULA:")) continue;

      // Pega o nome da seção (primeira linha)
      const sectionName = trimmed.split("\n")[0] ?? "Seção";

      chunks.push({
        text: trimmed,
        source: header,
        section: sectionName,
      });
    }
  }

  return chunks;
}

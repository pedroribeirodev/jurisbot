# JurisBot — Busca Semântica sobre Legislação Municipal

Busca em legislação municipal por significado, não por palavra exata. O advogado escreve "barraca de rua" e o sistema encontra o artigo que fala de "comércio ambulante".

## Como funciona

1. Documentos de legislação são divididos por artigo (chunking)
2. Cada artigo vira um vetor de 3072 números via API do Google (embedding)
3. Vetores são armazenados no PostgreSQL com pgvector
4. Quando o usuário faz uma pergunta, ela também vira um vetor
5. O pgvector calcula quais artigos têm vetores mais próximos da pergunta (cosine similarity)

## Exemplo

```
$ npx ts-node src/index.ts --query "onde não pode ter barraca de rua?"

[73.3% similar] DECRETO Nº 142/2024 — Art. 1º
Fica proibido o comércio ambulante nas calçadas da Rua Principal,
Rua das Flores e Praça Central...

[73.2% similar] DECRETO Nº 142/2024 — Art. 4º
É vedada a comercialização de bebidas alcoólicas por ambulantes
em qualquer logradouro público...
```

A palavra "barraca" não existe em nenhum documento. O embedding entendeu que "barraca de rua" e "comércio ambulante" têm significado próximo.

## Setup

```bash
npm install
docker compose up -d
```

Cria um `.env` com sua chave do Google AI Studio:

```
GEMINI_API_KEY=sua-chave-aqui
```

Chave gratuita em https://aistudio.google.com/apikey

## Uso

Indexar documentos:

```bash
npx ts-node src/index.ts --index ./legislacao
```

Buscar:

```bash
npx ts-node src/index.ts --query "posso construir perto do rio?"
```

## Estrutura

```
src/
├── chunker.ts      # Divide documentos por artigo
├── embeddings.ts   # Gera vetores via Google Gemini Embedding API
├── db.ts           # PostgreSQL + pgvector (insert e busca por similaridade)
└── index.ts        # CLI com dois comandos: --index e --query
```

## Stack

- TypeScript
- Google Gemini Embedding API (gemini-embedding-001, free tier)
- PostgreSQL + pgvector (Docker)

## O que aprendi construindo isso

Embeddings transformam texto em coordenadas num espaço matemático. Textos com significado parecido ficam em coordenadas próximas, mesmo usando palavras diferentes. O modelo de embedding aprendeu isso lendo bilhões de textos — é caixa preta, mas funciona.

O pgvector sempre retorna os N resultados mais próximos, mesmo que sejam distantes. Isso é o mesmo mecanismo por trás da alucinação em LLMs: o sistema nunca diz "não sei", sempre retorna o mais provável. Por isso threshold de similaridade é essencial em qualquer sistema de busca semântica.

Chunking por estrutura do documento (artigos de lei) funciona muito melhor que chunking por tokens fixos. Cada artigo tem um significado específico e gera um embedding mais preciso.

---

Parte da minha trilha de estudos em IA aplicada.

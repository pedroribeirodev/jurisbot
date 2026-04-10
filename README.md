# MediConsulta — RAG sobre Bulas de Medicamentos

Sistema de perguntas e respostas sobre medicamentos usando RAG (Retrieval-Augmented Generation). O usuário pergunta em linguagem natural e recebe uma resposta simples baseada nas bulas, com citação das fontes.

## Como funciona

1. Bulas são divididas por seção (indicações, contraindicações, posologia, interações, efeitos colaterais)
2. Cada seção vira um vetor de 3072 números via Google Gemini Embedding API
3. Vetores ficam no PostgreSQL com pgvector
4. Quando o usuário pergunta, a pergunta vira vetor e o banco busca as seções mais próximas
5. As seções encontradas vão como contexto pro Gemini, que gera uma resposta em linguagem simples
6. Se nenhuma seção passa do threshold de similaridade, o sistema diz "não encontrei" ao invés de inventar

Isso é RAG: Retrieval (busca semântica) + Augmented (contexto das bulas) + Generation (LLM responde).

## Exemplo

```
$ npx ts-node src/index.ts --query "qual a dosagem de ibuprofeno pra criança de 8 anos?"

Resposta:
De acordo com a bula do Ibuprofeno, para crianças acima de 6 meses,
a dosagem é de 5mg a 10mg por quilo de peso da criança, a cada 6 a 8 horas.
Consulte sempre um médico ou farmacêutico.

--- Fontes ---
[74.2%] BULA: IBUPROFENO 400mg — POSOLOGIA
[73.6%] BULA: DIPIRONA SÓDICA 500mg — POSOLOGIA
```

Perguntas fora do domínio são rejeitadas:

```
$ npx ts-node src/index.ts --query "o homem foi a lua?"

Não encontrei informação relevante nas bulas sobre essa pergunta.
Consulte um farmacêutico ou médico.
```

## Setup

```bash
npm install
docker compose up -d
```

Cria um `.env`:

```
GEMINI_API_KEY=sua-chave-aqui
```

Chave gratuita em https://aistudio.google.com/apikey

## Uso

Indexar bulas:

```bash
npx ts-node src/index.ts --index ./bulas.txt
```

Perguntar:

```bash
npx ts-node src/index.ts --query "posso tomar dipirona com amoxicilina?"
```

## O que tem de diferente do JurisBot

O JurisBot (branch main) faz busca semantica e retorna os documentos crus. O MediConsulta adiciona a camada de geração: os documentos encontrados vão como contexto pro LLM, que responde em linguagem simples citando as fontes. Essa é a diferença entre busca semantica e RAG completo.

Outra adição: threshold de similaridade. Abaixo de 55%, o sistema descarta os resultados e diz que não encontrou. Isso evita que o LLM alucine com contexto irrelevante — o mesmo mecanismo que faz LLMs inventarem respostas quando não sabem.

## Stack

- TypeScript
- Google Gemini Embedding API (embeddings, free tier)
- Google Gemini Flash (geração de resposta, free tier)
- PostgreSQL + pgvector (Docker)

---

Parte da minha trilha de estudos em IA aplicada.

# LectureMate AI – RAG-Powered Study Assistant

An AI-powered study assistant that helps students understand their study materials by uploading PDF documents and asking questions based on their content.

**Live Application:** https://lecturemate-ai-alpha.vercel.app/

## Overview

LectureMate AI uses Retrieval-Augmented Generation (RAG) to provide context-aware answers from uploaded study documents.

Instead of generating answers from general knowledge alone, the application retrieves relevant passages from uploaded PDFs and uses Google's Gemini API to generate answers grounded in those documents.

## Features

- **PDF Upload:** Upload study materials in PDF format.
- **Cloud Storage:** Store uploaded documents using Supabase Storage.
- **Text Extraction:** Extract text from uploaded PDF documents.
- **Text Chunking:** Divide documents into smaller sections for efficient retrieval.
- **AI Embeddings:** Generate document embeddings using Gemini.
- **Vector Search:** Retrieve relevant document sections using Supabase vector search.
- **RAG Question Answering:** Generate answers using retrieved document context.
- **Source References:** Display relevant passages used to generate answers.
- **Multiple Documents:** Manage and query uploaded study materials.
- **Chat History:** Save, reopen, continue, and delete previous conversations.
- **Error Handling:** Display appropriate loading and error states.

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Full-stack application |
| React.js | Frontend user interface |
| JavaScript | Application logic |
| Tailwind CSS | Styling |
| Google Gemini API | AI responses and embeddings |
| Supabase | Cloud storage and database |
| PostgreSQL + pgvector | Vector storage and similarity search |
| React Markdown | Formatted AI responses |
| Vercel | Application deployment |
| Git & GitHub | Version control |

## How It Works

1. The student uploads a PDF document.
2. The application extracts text from the PDF.
3. The extracted text is divided into smaller chunks.
4. Gemini generates embeddings for the document chunks.
5. The chunks and embeddings are stored in Supabase.
6. The student asks a question about the uploaded material.
7. The question is converted into an embedding.
8. Supabase performs similarity search to retrieve relevant passages.
9. Gemini generates an answer using the retrieved context.
10. The application displays the answer along with relevant source passages.

## System Architecture

```text
          STUDENT
             |
             v
       NEXT.JS FRONTEND
             |
             v
          NEXT.JS API
             |
      PDF TEXT EXTRACTION
             |
        TEXT CHUNKING
             |
      GEMINI EMBEDDINGS
             |
             v
     SUPABASE DATABASE
        (pgvector)

    -------------------------

       STUDENT ASKS QUESTION
             |
             v
      QUESTION EMBEDDING
             |
             v
    SUPABASE VECTOR SEARCH
             |
             v
    RELEVANT DOCUMENT CONTEXT
             |
             v
          GEMINI API
             |
             v
      ANSWER GENERATION
             |
             v
       ANSWER + SOURCES
```

## Project Structure

```text
lecturemate-ai/
|
├── app/
│   ├── api/
│   │   ├── ask/
│   │   ├── build-cloud-index/
│   │   ├── build-index/
│   │   ├── chat-history/
│   │   │   └── [id]/
│   │   ├── cloud-rag/
│   │   ├── cloud-upload/
│   │   ├── documents/
│   │   │   └── [id]/
│   │   ├── rag/
│   │   └── upload/
│   |
│   ├── lib/
│   │   ├── chunk-text.js
│   │   ├── create-embedding.js
│   │   ├── generate-cloud-rag-answer.js
│   │   ├── read-cloud-pdf.js
│   │   ├── retrieve-cloud.js
│   │   ├── similarity.js
│   │   ├── supabase-admin.js
│   │   └── supabase.js
│   |
│   ├── page.js
│   └── globals.css
|
├── public/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Udayadharshini/lecturemate-ai.git
```

### 2. Navigate to the project

```bash
cd lecturemate-ai
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env.local` file in the root directory.

Add the following variables using your own credentials:

```env
GEMINI_API_KEY=your_gemini_api_key

NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_key

SUPABASE_SECRET_KEY=your_supabase_secret_key
```

### 5. Start the development server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## Testing

The application was tested with document-based questions to verify:

- Relevant information retrieval from uploaded PDFs.
- AI-generated answers grounded in document content.
- Display of retrieved source passages.
- Appropriate responses when requested information is unavailable in the uploaded document.
- Document and conversation management.

## Future Improvements

- User authentication and document ownership.
- API access protection and rate limiting.
- Enhanced document processing.
- Support for additional document formats.
- Improved retrieval accuracy.
- More advanced study and learning tools.

## Author

**Udaya Dharshini**

B.Tech – Computer Science and Engineering (Artificial Intelligence)

GitHub: https://github.com/Udayadharshini

## Deployment

Live Application: https://lecturemate-ai-alpha.vercel.app/

---

*Built with Next.js, Gemini API and Supabase to make studying smarter through Retrieval-Augmented Generation.*

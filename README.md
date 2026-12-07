# LectureMate AI – AI-Powered Study Notes Assistant

LectureMate AI is an AI-powered study assistant designed to help students understand their lecture notes more effectively. It allows students to enter their study notes, ask questions, and generate simple, structured summaries using Google's Gemini API.

## Features

- **AI Question Answering:** Ask questions based on your provided study notes.
- **Study Summary:** Generate concise summaries with introductions, key concepts, and important points.
- **Streaming Responses:** Receive AI-generated responses through a streaming API.
- **Markdown Formatting:** Displays answers with headings, bold text, and bullet points.
- **Quick Questions:** Use suggested questions to get started quickly.
- **Input Validation:** Checks empty inputs and character limits.
- **Error Handling:** Displays helpful messages when requests fail.
- **Clear Option:** Reset notes, questions, answers, and summaries.

## Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend user interface |
| Next.js | Full-stack application framework |
| JavaScript | Application logic |
| Tailwind CSS | User interface styling |
| Google Gemini API | AI-powered responses |
| React Markdown | Formatting AI-generated content |
| Git & GitHub | Version control and source code management |
| Vercel | Planned deployment platform |

## How It Works

1. Students paste their lecture notes into the application.
2. Students enter a question or select a suggested question.
3. The frontend sends the notes and question to the Next.js API route.
4. The backend securely communicates with the Gemini API.
5. Gemini generates a response based on the provided notes.
6. The response is streamed back and displayed in the application.

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Udayadharshini/lecturemate-ai.git
```

### 2. Navigate to the project folder

```bash
cd lecturemate-ai
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure the environment variable

Create a `.env.local` file in the project root and add:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

Replace the placeholder with your own Gemini API key.

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment Variables

| Variable | Description |
|---|---|
| GEMINI_API_KEY | Google Gemini API key used by the backend |

**Security:** Never upload `.env.local` or expose your API key in frontend code or public repositories.

## Project Structure

```text
lecturemate-ai/
│
├── app/
│   ├── api/
│   │   └── ask/
│   │       └── route.js
│   ├── page.js
│   ├── layout.js
│   └── globals.css
│
├── public/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Future Improvements

- Additional study tools and learning features.
- Improved response performance and reliability.
- Enhanced mobile responsiveness.
- Public deployment and live application testing.

## Author

**Udaya Dharshini**

GitHub: [Udayadharshini](https://github.com/Udayadharshini)

Vercel: https://lecturemate-9ptywkwi0-udayadharshinis-projects.vercel.app/

---

Built to make learning easier with AI.

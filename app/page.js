"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";

export default function Home() {
  const [notes, setNotes] = useState("");
  const [question, setQuestion] = useState("");

const [answer, setAnswer] = useState("");
const [summary, setSummary] = useState("");
const [error, setError] = useState("");
const [loading, setLoading] = useState(false);

  const handleClear = () => {
  setNotes("");
  setQuestion("");
  setAnswer("");
  setSummary("");
  setError("");
};

  // Send notes and question to backend
  const handleGenerate = async () => {
    setError("");
    setAnswer("");

    if (!notes.trim()) {
      setError("Please enter your study notes.");
      return;
    }

    if (!question.trim()) {
      setError("Please enter your question.");
      return;
    }

    if (notes.length > 10000 || question.length > 1000) {
      setError("Your input is too long. Please shorten it.");
      return;
    }

    try {
      setLoading(true);

      // Send data to our Next.js backend
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          notes: notes,
          question: question,
        }),
      });

// Check for backend errors
if (!response.ok) {
  const data = await response.json();
  throw new Error(data.error || "Something went wrong.");
}

// Read Gemini's streaming response
const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();

  if (done) {
    break;
  }

  const text = decoder.decode(value, { stream: true });

  // Display each incoming part immediately
  setAnswer((previousAnswer) => previousAnswer + text);
}

// Process any remaining text
const remainingText = decoder.decode();

if (remainingText) {
  setAnswer((previousAnswer) => previousAnswer + remainingText);
}
    } catch (err) {
      setError(err.message || "Unable to generate an answer.");

    } finally {
      setLoading(false);
    }
  };

  const handleSummary = async () => {
  setError("");
  setSummary("");

  if (!notes.trim()) {
    setError("Please enter your study notes first.");
    return;
  }

  if (notes.length > 10000) {
    setError("Your notes are too long. Please shorten them.");
    return;
  }

  try {
    setLoading(true);

    const response = await fetch("/api/ask", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        notes: notes,
        question: "Create a short study summary of these notes. Include a brief introduction, important points and key concepts. Use simple student-friendly language.",
      }),
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || "Unable to generate summary.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      const text = decoder.decode(value, { stream: true });
      setSummary((previous) => previous + text);
    }

    const remainingText = decoder.decode();

    if (remainingText) {
      setSummary((previous) => previous + remainingText);
    }

  } catch (err) {
    setError(err.message || "Unable to generate summary.");

  } finally {
    setLoading(false);
  }
};

  return (
    <main className="min-h-screen bg-slate-950 text-white px-6 py-10">
      <div className="max-w-4xl mx-auto">

        <h1 className="text-3xl font-bold text-blue-400">
          LectureMate AI
        </h1>

        <div className="mt-16 text-center">
          <h2 className="text-4xl font-bold">
            Study Smarter, Not Harder.
          </h2>

          <p className="mt-4 text-slate-400">
            Your personal AI study assistant.
            Understand your notes with the power of AI.
          </p>
        </div>

        <div className="mt-12 space-y-6">

          {/* Study Notes */}
          <div>
            <label className="block mb-2 font-semibold">
              Your Study Notes
            </label>

            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Paste your lecture notes here..."
              className="w-full h-48 rounded-xl bg-slate-900 border border-slate-700 p-4 outline-none focus:border-blue-500"
            />
          </div>

          {/* Student Question */}
          <div>
            <label className="block mb-2 font-semibold">
              Ask Your Question
            </label>

            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="What would you like to understand?"
              className="w-full rounded-xl bg-slate-900 border border-slate-700 p-4 outline-none focus:border-blue-500"
            />
          </div>

          {/* Quick Question Suggestions */}
<div className="mt-3">
  <p className="text-sm text-slate-400 mb-3">
    Quick Questions:
  </p>

  <div className="flex flex-wrap gap-2">
    {[
      "Explain this topic",
      "Give me a short summary",
      "List important points",
      "Create 5 exam questions",
    ].map((item) => (
      <button
        key={item}
        onClick={() => setQuestion(item)}
        className="rounded-full border border-slate-600 px-4 py-2 text-sm text-slate-300 hover:bg-blue-600 hover:text-white transition"
      >
        {item}
      </button>
    ))}
  </div>
</div>

          {/* Generate Answer */}
          <div className="flex gap-4">
  <button
    onClick={handleGenerate}
    disabled={loading}
    className="flex-1 rounded-xl bg-blue-600 py-4 font-semibold hover:bg-blue-700 transition disabled:opacity-50"
  >
    {loading ? "Generating Answer..." : "Generate Answer"}
  </button>

  <button
    onClick={handleClear}
    disabled={loading}
    className="rounded-xl border border-slate-600 px-6 py-4 font-semibold hover:bg-slate-800 transition disabled:opacity-50"
  >
    Clear
  </button>
</div>

{/* Generate Answer */}
<div className="flex gap-4">
  {/* Keep your existing Generate Answer and Clear buttons here */}
</div>

{/* Generate Study Summary */}
<button
  onClick={handleSummary}
  disabled={loading}
  className="w-full rounded-xl bg-purple-600 py-4 font-semibold hover:bg-purple-700 transition disabled:opacity-50"
>
  {loading ? "Generating Summary..." : "Generate Study Summary"}
</button>


          {/* Loading Message */}
          {loading && (
            <p className="text-blue-400 text-center">
              LectureMate AI is thinking...
            </p>
          )}

          {/* Error Message */}
          {error && (
            <p className="text-red-400 font-medium">
              {error}
            </p>
          )}

          {/* AI Answer */}
          {answer && (
            <div className="rounded-xl bg-slate-900 border border-slate-700 p-6">
              <h3 className="text-xl font-bold text-blue-400 mb-3">
                LectureMate AI Answer
              </h3>

              <div className="text-slate-200 leading-7">
  <ReactMarkdown
    components={{
      h1: ({ children }) => (
        <h1 className="text-2xl font-bold text-blue-400 mb-3">
          {children}
        </h1>
      ),
      h2: ({ children }) => (
        <h2 className="text-xl font-bold text-blue-300 mt-4 mb-2">
          {children}
        </h2>
      ),
      strong: ({ children }) => (
        <strong className="font-bold text-white">
          {children}
        </strong>
      ),
      li: ({ children }) => (
        <li className="ml-6 list-disc mb-2">{children}</li>
      ),
    }}
  >
    {answer}
  </ReactMarkdown>
</div>
            </div>
          )}

          {/* Study Summary */}
{summary && (
  <div className="rounded-xl bg-slate-900 border border-purple-500 p-6">
    <h3 className="text-xl font-bold text-purple-400 mb-3">
      Your Study Summary
    </h3>

    <div className="text-slate-200 leading-7">
      <ReactMarkdown>{summary}</ReactMarkdown>
    </div>
  </div>
)}

        </div>
      </div>
    </main>
  );
}

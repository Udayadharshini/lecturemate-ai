"use client";

import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";

export default function Home() {
  const [notes, setNotes] = useState("");
  const [question, setQuestion] = useState("");
  const [mode, setMode] = useState("rag");

  const [answer, setAnswer] = useState("");
  const [summary, setSummary] = useState("");
  const [sources, setSources] = useState([]);
  const [chatHistory, setChatHistory] = useState([]);
  const [savedConversations, setSavedConversations] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // PDF upload and document states
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [selectedDocumentId, setSelectedDocumentId] = useState("");
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [indexing, setIndexing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Load previously uploaded PDFs from Supabase
  const loadDocuments = async () => {
    try {
      const response = await fetch("/api/documents");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load documents.");
      }

      const loadedDocuments = data.documents || [];
      setDocuments(loadedDocuments);

      setSelectedDocumentId((previousId) => {
        const exists = loadedDocuments.some(
          (document) => document.id === previousId
        );

        if (exists) return previousId;

        return loadedDocuments.length > 0
          ? loadedDocuments[0].id
          : "";
      });
    } catch (err) {
      console.error("Document loading error:", err);
      setError("Unable to load your uploaded documents.");
    }
  };

  // Load documents when the page opens
  useEffect(() => {
    loadDocuments();
  }, []);

  // Delete selected PDF
  const handleDeleteDocument = async () => {
    if (!selectedDocumentId) return;

    const selectedDocument = documents.find(
      (document) => document.id === selectedDocumentId
    );

    if (!selectedDocument) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ${selectedDocument.file_name}? This will permanently delete its PDF and indexed chunks.`
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");
      setUploadMessage("");

      const response = await fetch(
        `/api/documents/${selectedDocumentId}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete document.");
      }

      const remainingDocuments = documents.filter(
        (document) => document.id !== selectedDocumentId
      );

      setDocuments(remainingDocuments);

      setSelectedDocumentId(
        remainingDocuments.length > 0
          ? remainingDocuments[0].id
          : ""
      );

      setAnswer("");
      setSources([]);
      setQuestion("");

      setUploadMessage("Document deleted successfully!");
    } catch (err) {
      setError(err.message || "Unable to delete document.");
    } finally {
      setDeleting(false);
    }
  };

  // Clear fields
  const handleClear = () => {
    setNotes("");
    setQuestion("");
    setAnswer("");
    setSummary("");
    setError("");
    setSources([]);
    setSessionId(null);
  };

  // Upload PDFs and build cloud indexes
  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      setUploadMessage("Please select PDF files.");
      return;
    }

    if (
      selectedFiles.some(
        (file) =>
          file.type !== "application/pdf" ||
          !file.name.toLowerCase().endsWith(".pdf")
      )
    ) {
      setUploadMessage("Only PDF files are allowed.");
      return;
    }

    if (
      selectedFiles.some(
        (file) =>
          file.size === 0 || file.size > 10 * 1024 * 1024
      )
    ) {
      setUploadMessage(
        "Each PDF must be greater than 0 bytes and smaller than 10 MB."
      );
      return;
    }

    try {
      setUploading(true);
      setError("");
      setUploadMessage("");

      const newlyUploaded = [];

      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];

        setUploadMessage(
          `Uploading ${i + 1} of ${selectedFiles.length}: ${file.name}`
        );

        const formData = new FormData();
        formData.append("file", file);

        // Upload PDF
        const uploadResponse = await fetch("/api/cloud-upload", {
          method: "POST",
          body: formData,
        });

        const uploadData = await uploadResponse.json();

        if (!uploadResponse.ok || !uploadData.success) {
          throw new Error(
            uploadData.message || `Upload failed: ${file.name}`
          );
        }

        const document = uploadData.document;

        setUploading(false);
        setIndexing(true);

        setUploadMessage(
          `Building cloud index for ${file.name}...`
        );

        // Build embeddings and save chunks
        const indexResponse = await fetch(
          "/api/build-cloud-index",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              documentId: document.id,
            }),
          }
        );

        const indexData = await indexResponse.json();

        if (!indexResponse.ok || !indexData.success) {
          throw new Error(
            indexData.message || `Indexing failed: ${file.name}`
          );
        }

        newlyUploaded.push({
          id: document.id,
          file_name: document.file_name,
          totalChunks: indexData.totalChunks,
        });

        setDocuments((previous) => [
          ...previous,
          {
            id: document.id,
            file_name: document.file_name,
          },
        ]);

        setSelectedDocumentId(document.id);
      }

      const totalChunks = newlyUploaded.reduce(
        (total, document) => total + document.totalChunks,
        0
      );

      setUploadMessage(
        `Success! ${newlyUploaded.length} PDF(s) uploaded and indexed with ${totalChunks} chunks.`
      );

      setSelectedFiles([]);
      setAnswer("");
      setSources([]);
      setQuestion("");
    } catch (err) {
      setUploadMessage(
        err.message || "Unable to upload and index PDFs."
      );
    } finally {
      setUploading(false);
      setIndexing(false);
    }
  };

  // Generate AI Answer

  const saveConversation = async ({
    question,
    answer,
    mode,
    sources = [],
  }) => {
    try {
      const response = await fetch("/api/chat-history", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionId,
          question,
          answer,
          mode,
          documentId: mode === "rag" ? selectedDocumentId : null,
          sources,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save chat.");
      }

      if (!sessionId) {
        setSessionId(data.sessionId);
      }

      await loadChatHistory();
    } catch (error) {
      console.error("Chat saving failed:", error);
    }
  };

  const loadChatHistory = async () => {
    try {
      setHistoryLoading(true);

      const response = await fetch("/api/chat-history");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error("Unable to load previous conversations.");
      }

      setSavedConversations(data.conversations || []);
    } catch (error) {
      console.error("History loading failed:", error);
    } finally {
      setHistoryLoading(false);
    }
  };

  const openConversation = (conversation) => {
    setSessionId(conversation.id);
    setMode(conversation.mode || "rag");
    setSelectedDocumentId(conversation.document_id || "");

    const messages = conversation.chat_messages || [];
    const formattedChats = [];
    let pendingQuestion = null;

    messages.forEach((message) => {
      if (message.role === "user") {
        pendingQuestion = message;
      } else if (
        message.role === "assistant" &&
        pendingQuestion
      ) {
        formattedChats.push({
          id: message.id,
          question: pendingQuestion.content,
          answer: message.content,
          sources: message.sources || [],
          mode: conversation.mode || "rag",
        });

        pendingQuestion = null;
      }
    });

    if (pendingQuestion) {
      formattedChats.push({
        id: pendingQuestion.id,
        question: pendingQuestion.content,
        answer: "",
        sources: [],
        mode: conversation.mode || "rag",
      });
    }

    setChatHistory(formattedChats);
    setAnswer("");
    setSources([]);
    setSummary("");
    setError("");
    setQuestion("");
  };

  useEffect(() => {
    loadChatHistory();
  }, []);

  // Generate an answer to the user's question
  const handleGenerate = async () => {
    setError("");

    if (!question.trim()) {
      setError("Please enter a question first.");
      return;
    }

    if (mode === "rag" && !selectedDocumentId) {
      setError("Please upload and select a PDF first.");
      return;
    }

    if (mode === "notes" && !notes.trim()) {
      setError("Please enter your study notes first.");
      return;
    }

    if (mode === "notes" && notes.length > 10000) {
      setError("Your notes are too long. Please shorten them.");
      return;
    }

    const chatId = Date.now();
    const currentQuestion = question.trim();
    const currentMode = mode;

    setAnswer("");
    setSources([]);

    setChatHistory((previous) => [
      ...previous,
      {
        id: chatId,
        question: currentQuestion,
        answer: "",
        sources: [],
        mode: currentMode,
      },
    ]);

    setQuestion("");

    try {
      setLoading(true);

      if (currentMode === "rag") {
        const response = await fetch("/api/cloud-rag", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            question: currentQuestion,
            documentId: selectedDocumentId,
          }),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Cloud RAG answer failed.");
        }

        const generatedAnswer = data.answer || "";
        const generatedSources = data.sources || [];

        setAnswer(generatedAnswer);
        setSources(generatedSources);

        await saveConversation({
          question: currentQuestion,
          answer: generatedAnswer,
          mode: currentMode,
          sources: generatedSources,
        });

        setChatHistory((previous) =>
          previous.map((chat) =>
            chat.id === chatId
              ? {
                  ...chat,
                  answer: generatedAnswer,
                  sources: generatedSources,
                }
              : chat
          )
        );
      } else {
        const response = await fetch("/api/ask", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            notes,
            question: currentQuestion,
          }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Something went wrong.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let generatedAnswer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          generatedAnswer += decoder.decode(value, {
            stream: true,
          });

          setAnswer(generatedAnswer);

          setChatHistory((previous) =>
            previous.map((chat) =>
              chat.id === chatId
                ? { ...chat, answer: generatedAnswer }
                : chat
            )
          );
        }

        generatedAnswer += decoder.decode();

        setAnswer(generatedAnswer);

        await saveConversation({
          question: currentQuestion,
          answer: generatedAnswer,
          mode: currentMode,
          sources: [],
        });

        setChatHistory((previous) =>
          previous.map((chat) =>
            chat.id === chatId
              ? { ...chat, answer: generatedAnswer }
              : chat
          )
        );
      }
    } catch (err) {
      setError(err.message || "Unable to generate an answer.");

      setChatHistory((previous) =>
        previous.map((chat) =>
          chat.id === chatId
            ? {
                ...chat,
                answer: "Sorry, I couldn't generate an answer. Please try again.",
              }
            : chat
        )
      );
    } finally {
      setLoading(false);
    }
  };
  // Generate Study Summary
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
          notes,
          question:
            "Create a short study summary of these notes. Include a brief introduction, important points and key concepts. Use simple student-friendly language.",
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

        const text = decoder.decode(value, {
          stream: true,
        });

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

  // Delete a saved conversation
  const deleteConversation = async (conversationId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `/api/chat-history/${conversationId}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete conversation.");
      }

      setSavedConversations((previous) =>
        previous.filter((item) => item.id !== conversationId)
      );

      if (sessionId === conversationId) {
        handleClear();
      }
    } catch (error) {
      console.error("Delete conversation error:", error);
      alert("Unable to delete conversation. Please try again.");
    }
  };

  // Regenerate an existing answer
  const handleRegenerate = async (chat) => {
    setError("");
    setLoading(true);

    try {
      let generatedAnswer = "";
      let generatedSources = [];

      if (chat.mode === "rag") {
        if (!selectedDocumentId) {
          throw new Error("Please select the PDF first.");
        }

        const response = await fetch("/api/cloud-rag", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            question: chat.question,
            documentId: selectedDocumentId,
          }),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Regeneration failed.");
        }

        generatedAnswer = data.answer || "";
        generatedSources = data.sources || [];
      } else {
        if (!notes.trim()) {
          throw new Error("Please enter your study notes first.");
        }

        const response = await fetch("/api/ask", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            notes,
            question: chat.question,
          }),
        });

        if (!response.ok) {
          throw new Error("Unable to regenerate the answer.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          generatedAnswer += decoder.decode(value, {
            stream: true,
          });
        }

        generatedAnswer += decoder.decode();
      }

      setChatHistory((previous) =>
        previous.map((item) =>
          item.id === chat.id
            ? {
                ...item,
                answer: generatedAnswer,
                sources: generatedSources,
              }
            : item
        )
      );

      setAnswer(generatedAnswer);
      setSources(generatedSources);
    } catch (error) {
      setError(error.message || "Unable to regenerate answer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="flex min-h-screen flex-col md:flex-row">

        {/* LEFT SIDEBAR */}
        <aside className="w-full md:w-80 shrink-0 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-900/80 p-5 space-y-6">

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-600 p-3">
              <span className="text-xl">🧠</span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-blue-400">
                LectureMate AI
              </h1>
              <p className="text-xs text-slate-400">
                Intelligent Study Assistant
              </p>
            </div>
          </div>

          <button
            onClick={handleClear}
            disabled={loading}
            className="w-full rounded-xl border border-slate-700 py-3 hover:bg-slate-800"
          >
            + New Chat
          </button>

          <div className="space-y-3">
            <h2 className="font-semibold text-slate-200">
              Study Mode
            </h2>

            <button
              onClick={() => {
                setMode("rag");
                setAnswer("");
                setSources([]);
                setSummary("");
                setError("");
              }}
              className={`w-full rounded-lg p-3 text-left ${
                mode === "rag"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              <span className="font-semibold">📚 Document RAG</span>
              <p className="mt-1 text-xs">
                Ask questions from PDFs
              </p>
            </button>

            <button
              onClick={() => {
                setMode("notes");
                setAnswer("");
                setSources([]);
                setSummary("");
                setError("");
              }}
              className={`w-full rounded-lg p-3 text-left ${
                mode === "notes"
                  ? "bg-purple-600 text-white"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              <span className="font-semibold">📝 My Notes</span>
              <p className="mt-1 text-xs">
                Ask questions from your notes
              </p>
            </button>
          </div>

          {/* PDF LIBRARY */}
          {mode === "rag" && (
            <div className="space-y-4 border-t border-slate-700 pt-5">
              <h2 className="font-semibold text-slate-200">
                Document Library
              </h2>

              <input
                type="file"
                accept=".pdf,application/pdf"
                multiple
                onChange={(e) => {
                  setSelectedFiles(
                    Array.from(e.target.files || [])
                  );
                  setUploadMessage("");
                }}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-xs"
              />

              {selectedFiles.length > 0 && (
                <div className="space-y-1 text-xs text-slate-300">
                  {selectedFiles.map((file, index) => (
                    <p key={`${file.name}-${index}`}>
                      📄 {file.name}
                    </p>
                  ))}
                </div>
              )}

              <button
                onClick={handleUpload}
                disabled={
                  uploading ||
                  indexing ||
                  deleting ||
                  selectedFiles.length === 0
                }
                className="w-full rounded-lg bg-blue-600 py-3 text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {uploading
                  ? "Uploading..."
                  : indexing
                  ? "Building Index..."
                  : "Upload and Index PDFs"}
              </button>

              {uploadMessage && (
                <p className="text-xs text-green-400">
                  {uploadMessage}
                </p>
              )}

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">
                  Select a document
                </label>

                <select
                  value={selectedDocumentId}
                  onChange={(e) => {
                    setSelectedDocumentId(e.target.value);
                    setAnswer("");
                    setSources([]);
                    setError("");
                  }}
                  disabled={deleting}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-sm text-white"
                >
                  <option value="">Select a PDF</option>
                  {documents.map((document) => (
                    <option
                      key={document.id}
                      value={document.id}
                    >
                      {document.file_name}
                    </option>
                  ))}
                </select>

                <button
                  onClick={handleDeleteDocument}
                  disabled={
                    !selectedDocumentId ||
                    deleting ||
                    uploading ||
                    indexing
                  }
                  className="w-full rounded-lg border border-red-500/50 py-2 text-sm text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                >
                  {deleting ? "Deleting..." : "Delete Selected PDF"}
                </button>
              </div>
            </div>
          )}

          {/* PREVIOUS CONVERSATIONS */}
          <div className="space-y-3 border-t border-slate-700 pt-5">
            <h2 className="font-semibold text-slate-200">
              Previous Conversations
            </h2>

            {historyLoading && (
              <p className="text-xs text-slate-400">
                Loading conversations...
              </p>
            )}

            {!historyLoading && savedConversations.length === 0 && (
              <p className="text-xs text-slate-500">
                No saved conversations yet.
              </p>
            )}

            <div className="max-h-64 space-y-2 overflow-y-auto">
              {savedConversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className="flex items-center gap-2 rounded-lg bg-slate-800 p-2"
                >
                  <button
                    onClick={() => openConversation(conversation)}
                    className={`min-w-0 flex-1 rounded-lg p-2 text-left text-sm transition ${
                      sessionId === conversation.id
                        ? "bg-blue-600/20 text-blue-300"
                        : "text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    <p className="truncate font-medium">
                      💬 {conversation.title}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {conversation.mode === "rag"
                        ? "Document RAG"
                        : "My Notes"}
                    </p>
                  </button>

                  <button
                    onClick={() => deleteConversation(conversation.id)}
                    title="Delete conversation"
                    className="rounded-lg p-2 text-red-400 hover:bg-red-500/10"
                  >
                    🗑️
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-700 pt-4">
            <p className="text-xs text-slate-500">
              Powered by Gemini AI
            </p>
            <p className="mt-1 text-xs text-slate-500">
              RAG • Semantic Search • Supabase
            </p>
          </div>
        </aside>
                {/* MAIN CHAT AREA */}
        <section className="flex min-w-0 flex-1 flex-col">

          {/* TOP HEADER */}
          <header className="flex items-center justify-between border-b border-slate-800 bg-slate-950/80 px-5 py-4">
            <div>
              <h2 className="font-semibold">
                AI Study Workspace
              </h2>
              <p className="text-xs text-slate-400">
                {mode === "rag"
                  ? "Document-grounded question answering"
                  : "Your personal notes assistant"}
              </p>
            </div>

            <span className="rounded-full border border-green-500/30 bg-green-500/10 px-3 py-1 text-xs text-green-400">
              ● System Ready
            </span>
          </header>

          {/* CHAT MESSAGES */}
          <div className="flex-1 space-y-6 overflow-y-auto p-5 md:p-8">

            {chatHistory.length === 0 && (
              <div className="flex min-h-[350px] flex-col items-center justify-center text-center">
                <div className="mb-5 rounded-2xl border border-blue-500/30 bg-blue-500/10 p-5">
                  <span className="text-4xl">🧠</span>
                </div>

                <h2 className="text-3xl font-bold">
                  Study Smarter,
                  <span className="text-blue-400"> Not Harder.</span>
                </h2>

                <p className="mt-3 max-w-md text-sm leading-6 text-slate-400">
                  Welcome to LectureMate AI. Upload your study
                  documents and ask questions to understand
                  concepts with AI-powered explanations.
                </p>

                <div className="mt-8 grid w-full max-w-lg grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-left">
                    <span className="text-xl">📖</span>
                    <h3 className="mt-2 font-semibold">
                      Learn from PDFs
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Get answers grounded in your documents.
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-left">
                    <span className="text-xl">💡</span>
                    <h3 className="mt-2 font-semibold">
                      Understand Concepts
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Get simple explanations for difficult topics.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {chatHistory.map((chat) => (
              <div key={chat.id} className="space-y-5">

                {/* USER MESSAGE */}
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-blue-600 p-4">
                    <p className="mb-2 text-xs font-semibold text-blue-100">
                      YOU
                    </p>
                    <p className="whitespace-pre-wrap text-sm leading-6">
                      {chat.question}
                    </p>
                  </div>
                </div>

                {/* AI RESPONSE */}
                <div className="flex justify-start">
                  <div className="w-full max-w-[95%] rounded-2xl rounded-bl-sm border border-slate-700 bg-slate-900 p-5">

                    <div className="mb-4 flex items-center gap-2">
                      <span>🧠</span>
                      <h3 className="font-bold text-blue-400">
                        LectureMate AI
                      </h3>
                    </div>

                    {chat.answer ? (
                      <>
                        <div className="prose prose-invert max-w-none text-sm leading-7">
                          <ReactMarkdown>
                            {chat.answer}
                          </ReactMarkdown>
                        </div>

                        <div className="mt-4 flex flex-wrap justify-end gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(chat.answer);
                                alert("Answer copied successfully!");
                              } catch (error) {
                                alert("Unable to copy answer.");
                              }
                            }}
                            className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 transition hover:bg-slate-800 hover:text-white"
                          >
                            📋 Copy Answer
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRegenerate(chat)}
                            disabled={loading}
                            className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-blue-300 transition hover:bg-slate-800 disabled:opacity-50"
                          >
                            🔄 Regenerate Answer
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="animate-pulse text-sm text-blue-300">
                        Generating your answer...
                      </p>
                    )}

                    {chat.mode === "rag" &&
                      chat.sources?.length > 0 && (
                        <div className="mt-6 border-t border-slate-700 pt-4">
                          <h4 className="mb-3 font-semibold text-blue-300">
                            📄 Retrieved Document Sources
                          </h4>

                          {chat.sources.map((source, index) => (
                            <div
                              key={`${chat.id}-${index}`}
                              className="mb-3 rounded-xl border border-slate-700 bg-slate-800 p-4"
                            >
                              <p className="font-semibold text-sm">
                                Passage {source.passage || index + 1}
                              </p>

                              <p className="mt-2 text-xs text-blue-300">
                                PDF: {source.fileName}
                              </p>

                              <p className="mt-1 text-xs text-slate-400">
                                Similarity: {source.similarity}
                              </p>

                              <p className="mt-3 text-sm leading-6 text-slate-300">
                                {source.text}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                  </div>
                </div>
              </div>
            ))}

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                {error}
              </div>
            )}

            {summary && (
              <div className="rounded-xl border border-purple-500/30 bg-slate-900 p-5">
                <h3 className="mb-3 font-bold text-purple-400">
                  Your Study Summary
                </h3>
                <ReactMarkdown>
                  {summary}
                </ReactMarkdown>
              </div>
            )}

            <div id="chat-bottom" />
          </div>

          {/* INPUT AREA */}
          <div className="border-t border-slate-800 bg-slate-950 p-5 md:px-8">

            {mode === "notes" && (
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Paste your study notes here..."
                className="mb-3 h-28 w-full rounded-xl border border-slate-700 bg-slate-900 p-4 text-sm outline-none focus:border-purple-500"
              />
            )}

            {mode === "notes" && (
              <button
                onClick={handleSummary}
                disabled={loading}
                className="mb-3 rounded-lg bg-purple-600 px-4 py-2 text-sm font-semibold hover:bg-purple-700 disabled:opacity-50"
              >
                Generate Study Summary
              </button>
            )}

            <div className="flex items-center gap-3 rounded-2xl border border-slate-700 bg-slate-900 p-2 focus-within:border-blue-500">

              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !loading) {
                    handleGenerate();
                  }
                }}
                placeholder="Ask LectureMate anything..."
                className="min-w-0 flex-1 bg-transparent p-3 text-sm text-white outline-none"
              />

              <button
                onClick={handleGenerate}
                disabled={loading || uploading || indexing || deleting}
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? "Thinking..." : "Send ↑"}
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <p className="text-xs text-slate-500">
                AI can make mistakes. Verify important information.
              </p>

              <button
                onClick={() => {
                  setChatHistory([]);
                  setQuestion("");
                  setAnswer("");
                  setSources([]);
                  setSummary("");
                  setError("");
                  setSessionId(null);
                }}
                disabled={loading}
                className="text-xs text-slate-400 hover:text-white disabled:opacity-50"
              >
                Clear Chat
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
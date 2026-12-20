
export function chunkText(text, chunkSize = 100, overlap = 20) {
  const cleanedText = text.replace(/\s+/g, " ").trim();

  let sections = cleanedText
    .split(/(?=\b\d+\.\s+)/)
    .map((section) => section.trim())
    .filter(Boolean);

  // Attach the document title to the first section
  if (sections.length > 1 && !/^\d+\.\s/.test(sections[0])) {
    sections[1] = sections[0] + " " + sections[1];
    sections.shift();
  }

  const chunks = [];

  for (const section of sections) {
    const words = section.split(/\s+/);

    if (words.length <= chunkSize) {
      chunks.push(section);
      continue;
    }

    let start = 0;

    while (start < words.length) {
      const end = start + chunkSize;
      const chunk = words.slice(start, end).join(" ");

      if (chunk.trim()) {
        chunks.push(chunk);
      }

      if (end >= words.length) break;

      start += chunkSize - overlap;
    }
  }

  return chunks;
}

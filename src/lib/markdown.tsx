/**
 * Simple Markdown renderer for AI responses.
 * Supports: headings, bold, inline code, code blocks, lists.
 */

export function renderMarkdown(text: string) {
  return text.split(/\n{2,}/).map((block, idx) => {
    // Code blocks
    if (block.startsWith('```')) {
      const lines = block.split('\n');
      const lang = lines[0].replace('```', '').trim();
      const code = lines.slice(1, lines.at(-1) === '```' ? -1 : undefined).join('\n');
      return (
        <pre key={idx} className="code-block">
          {lang && <span className="code-lang">{lang}</span>}
          <code>{code}</code>
        </pre>
      );
    }

    // Headings
    if (block.startsWith('# '))
      return <h3 key={idx} className="text-[15px] font-bold text-white/90 mt-3 mb-1.5">{block.slice(2)}</h3>;
    if (block.startsWith('## '))
      return <h4 key={idx} className="text-[14px] font-semibold text-white/80 mt-2.5 mb-1">{block.slice(3)}</h4>;

    // Unordered list
    if (/^[-*] /m.test(block)) {
      return (
        <ul key={idx} className="list-disc list-inside space-y-1 my-1.5 text-[13.5px] leading-relaxed">
          {block.split('\n').filter(Boolean).map((line, j) => (
            <li key={j}>{renderInline(line.replace(/^[-*]\s*/, ''))}</li>
          ))}
        </ul>
      );
    }

    // Ordered list
    if (/^\d+\.\s/m.test(block)) {
      return (
        <ol key={idx} className="list-decimal list-inside space-y-1 my-1.5 text-[13.5px] leading-relaxed">
          {block.split('\n').filter(Boolean).map((line, j) => (
            <li key={j}>{renderInline(line.replace(/^\d+\.\s*/, ''))}</li>
          ))}
        </ol>
      );
    }

    // Paragraph
    return <p key={idx} className="text-[13.5px] leading-[1.65] my-1">{renderInline(block)}</p>;
  });
}

function renderInline(text: string) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**'))
      return <strong key={i} className="font-semibold text-white/90">{part.slice(2, -2)}</strong>;
    if (part.startsWith('`') && part.endsWith('`'))
      return <code key={i} className="inline-code">{part.slice(1, -1)}</code>;
    return <span key={i}>{part}</span>;
  });
}

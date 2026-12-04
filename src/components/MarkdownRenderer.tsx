import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function extractCodeText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractCodeText).join('');
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractCodeText(node.props.children);
  }
  return '';
}

const CodeBlock: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [copied, setCopied] = useState(false);

  let language = 'code';
  if (React.isValidElement<{ className?: string }>(children)) {
    const cls = children.props.className || '';
    const match = /language-([\w-]+)/.exec(cls);
    if (match?.[1]) {
      language = match[1];
    }
  }

  const rawCode = extractCodeText(children).replace(/\n$/, '');

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(rawCode);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div
      className="my-3 overflow-hidden rounded-xl border border-purple-500/25 bg-[#07050E]"
      dir="ltr"
    >
      <div className="flex items-center justify-between border-b border-purple-500/20 bg-purple-950/35 px-3.5 py-2 text-xs">
        <span className="font-mono text-purple-300/85">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs text-zinc-300 transition hover:bg-purple-500/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
          aria-label="Copy code"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-300">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed text-zinc-100">
        <code>{rawCode}</code>
      </pre>
    </div>
  );
};

interface MarkdownRendererProps {
  content: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  return (
    <div dir="auto" className="text-[15px] leading-7 text-zinc-100 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
          code: ({ children, ...props }) => (
            <code
              {...props}
              className="rounded-md border border-purple-500/25 bg-purple-950/55 px-1.5 py-0.5 font-mono text-[0.85em] text-purple-200"
            >
              {children}
            </code>
          ),
          p: ({ children }) => (
            <p className="mb-3 last:mb-0" dir="auto">
              {children}
            </p>
          ),
          h1: ({ children }) => (
            <h1 className="font-display mb-3 mt-4 text-xl font-semibold text-white first:mt-0" dir="auto">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="font-display mb-2.5 mt-4 text-lg font-semibold text-purple-100 first:mt-0" dir="auto">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="font-display mb-2 mt-3 text-base font-semibold text-purple-200 first:mt-0" dir="auto">
              {children}
            </h3>
          ),
          ul: ({ children }) => (
            <ul className="mb-3 list-disc space-y-1.5 pl-5 marker:text-purple-400 last:mb-0" dir="auto">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-3 list-decimal space-y-1.5 pl-5 marker:text-purple-400 last:mb-0" dir="auto">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="my-3 rounded-xl border border-purple-500/25 bg-purple-950/25 px-4 py-2.5 text-zinc-300 italic">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-purple-300 underline decoration-purple-500/50 underline-offset-4 transition hover:text-purple-200"
            >
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-xl border border-purple-500/20">
              <table className="w-full border-collapse text-left text-sm tabular-nums">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-purple-950/50 text-purple-100">{children}</thead>
          ),
          th: ({ children }) => (
            <th className="border-b border-purple-500/20 px-3 py-2 font-medium">{children}</th>
          ),
          td: ({ children }) => (
            <td className="border-b border-purple-500/10 px-3 py-2 text-zinc-300">{children}</td>
          ),
          hr: () => <hr className="my-4 border-purple-500/20" />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

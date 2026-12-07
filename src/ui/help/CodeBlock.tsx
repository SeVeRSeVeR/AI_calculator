import { useEffect, useRef, useState } from 'react';

interface CodeBlockProps {
  code: string;
  lang?: string;
  copyLabel: string;
  copiedLabel: string;
}

/** Блок кода с кнопкой копирования (clipboard с fallback на textarea). */
export function CodeBlock({ code, lang, copyLabel, copiedLabel }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = code;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        return;
      }
    }
    setCopied(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="code-block">
      <pre>
        <code data-lang={lang}>{code}</code>
      </pre>
      <button type="button" className="code-block-copy" onClick={copy} aria-live="polite">
        {copied ? copiedLabel : copyLabel}
      </button>
    </div>
  );
}
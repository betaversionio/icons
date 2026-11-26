'use client';

import { useEffect, useState } from 'react';
import { Copy, TickCircle } from 'iconsax-react';
import type { HighlighterCore } from 'shiki/core';
import { Button } from '@icons/ui/components/button';
import { toast } from '@icons/ui/components/sonner';
import { cn } from '@icons/ui/lib/utils';

export type Lang = 'tsx' | 'css' | 'html' | 'bash';

// One highlighter for the page, loaded on first use with only the languages we show.
let highlighter: Promise<HighlighterCore> | null = null;
function getHighlighter() {
  highlighter ??= Promise.all([import('shiki/core'), import('shiki/engine/javascript')]).then(([{ createHighlighterCore }, { createJavaScriptRegexEngine }]) =>
    createHighlighterCore({
      themes: [import('shiki/themes/github-light.mjs'), import('shiki/themes/github-dark.mjs')],
      langs: [import('shiki/langs/tsx.mjs'), import('shiki/langs/css.mjs'), import('shiki/langs/html.mjs'), import('shiki/langs/bash.mjs')],
      engine: createJavaScriptRegexEngine(),
    }),
  );
  return highlighter;
}

/** Highlighted, copyable code. Plain text until the highlighter has loaded. */
export function CodeBlock({ title, code, lang }: { title: string; code: string; lang: Lang }) {
  const [html, setHtml] = useState<{ code: string; html: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let live = true;
    getHighlighter().then((h) => {
      // Shiki escapes the code; the markup is only its own spans.
      const out = h.codeToHtml(code, { lang, themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false });
      if (live) setHtml({ code, html: out });
    });
    return () => {
      live = false;
    };
  }, [code, lang]);

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success(`${title} copied`);
    setTimeout(() => setCopied(false), 1500);
  };

  const pre = 'overflow-x-auto p-3 font-mono text-[11.5px] leading-relaxed [&_pre]:outline-none';
  return (
    <div className="overflow-hidden rounded-xl border bg-muted/20">
      <div className="flex items-center justify-between border-b py-1 pr-1 pl-3">
        <span className="text-xs font-medium text-muted-foreground">{title}</span>
        <Button variant="ghost" size="icon-sm" aria-label={`Copy ${title}`} onClick={copy}>
          {copied ? <TickCircle color="currentColor" variant="Bold" className="text-emerald-500" /> : <Copy color="currentColor" />}
        </Button>
      </div>
      {html?.code === code ? (
        <div className={pre} dangerouslySetInnerHTML={{ __html: html.html }} />
      ) : (
        <pre className={cn(pre, 'text-foreground/80')}>{code}</pre>
      )}
    </div>
  );
}

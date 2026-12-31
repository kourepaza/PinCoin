'use client';

/**
 * Inline script that the browser runs synchronously while parsing the HTML, before
 * the first paint. The server emits `text/javascript` so it executes; on the client it
 * is `text/plain` so React neither warns about <script> tags nor re-runs it.
 * Pattern from the Next.js guide "Preventing flash before hydration".
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

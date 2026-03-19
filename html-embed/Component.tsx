'use client'

import React, { useEffect, useRef } from 'react'

type Props = {
  html?: string | null
}

export const HtmlEmbedBlock: React.FC<Props> = ({ html }) => {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container || !html) return

    // Parse the embed code, separating <script> tags from other HTML.
    // dangerouslySetInnerHTML does not execute scripts, so we recreate them
    // as real DOM elements so third-party embed scripts actually run.
    const parser = new DOMParser()
    const parsed = parser.parseFromString(html, 'text/html')
    const scripts = Array.from(parsed.querySelectorAll('script'))
    scripts.forEach((s) => s.remove())

    container.innerHTML = parsed.body.innerHTML

    // Execute scripts in order: await each external script's load event before
    // running the next one, so inline scripts can safely call APIs defined by
    // preceding loader scripts (e.g. BBDonorFormLoader).
    let chain = Promise.resolve()
    for (const original of scripts) {
      chain = chain.then(
        () =>
          new Promise<void>((resolve) => {
            const script = document.createElement('script')
            Array.from(original.attributes).forEach((attr) => {
              script.setAttribute(attr.name, attr.value)
            })
            if (original.textContent) {
              script.textContent = original.textContent
            }
            if (script.src) {
              script.onload = () => resolve()
              script.onerror = () => resolve()
            }
            container.appendChild(script)
            if (!script.src) resolve()
          }),
      )
    }

    return () => {
      container.innerHTML = ''
    }
  }, [html])

  return <div ref={containerRef} />
}

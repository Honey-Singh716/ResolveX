import React, { useEffect, useRef } from 'react'
import './resolvex-intro.css'

interface ResolveXIntroProps {
  onComplete: () => void
}

export const ResolveXIntro: React.FC<ResolveXIntroProps> = ({ onComplete }) => {
  const frame = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    document.body.classList.add('rx-intro-active')
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return
      if (event.data?.type === 'resolvex-intro-complete') onComplete()
    }

    window.addEventListener('message', handleMessage)
    const fallbackTimer = window.setTimeout(onComplete, 12000)
    return () => {
      window.removeEventListener('message', handleMessage)
      window.clearTimeout(fallbackTimer)
      document.body.classList.remove('rx-intro-active')
    }
  }, [onComplete])

  return (
    <iframe
      ref={frame}
      className="rx-intro-frame"
      src="/intro.html"
      title="ResolveX intro animation"
      allow="autoplay"
    />
  )
}

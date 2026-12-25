'use client'

/**
 * OAuth Success Page - 登录成功页面
 *
 * 通过 postMessage 通知父窗口，然后自动关闭。
 * 副作用放在 useEffect 中，避免渲染期弹窗关闭与 React 严格模式重复触发。
 */

import { useEffect, useRef } from 'react'

export default function OAuthSuccessPage() {
  const sent = useRef(false)

  useEffect(() => {
    if (sent.current || typeof window === 'undefined') return
    sent.current = true

    if (window.opener) {
      try {
        window.opener.postMessage({ type: 'oauth-success' }, window.location.origin)
      } catch {
        // opener 可能已关闭
      }
    }
    window.close()
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-4">
        <div className="w-6 h-6 border-2 border-muted border-t-primary rounded-full animate-spin mx-auto" />
        <p className="text-muted-foreground">登录成功，正在关闭...</p>
      </div>
    </div>
  )
}

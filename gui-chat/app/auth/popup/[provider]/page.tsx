'use client'

/**
 * OAuth Popup Page - 弹窗中的 OAuth 登录页面
 *
 * 使用 next-auth/react 的 signIn 触发 OAuth 流程。
 * signIn 属于副作用，必须放在 useEffect 中，避免渲染期触发导航与重复调用。
 */

import { signIn } from 'next-auth/react'
import { useParams } from 'next/navigation'
import { useEffect, useRef } from 'react'

export default function OAuthPopupPage() {
  const params = useParams()
  const provider = params.provider as string
  const triggered = useRef(false)

  useEffect(() => {
    if (triggered.current) return
    triggered.current = true

    if (typeof window !== 'undefined') {
      sessionStorage.setItem('oauth-popup', 'true')
    }

    signIn(provider, { callbackUrl: '/auth/popup/success' }).catch(() => {
      // signIn 失败时保留当前页面，避免弹窗静默消失
    })
  }, [provider])

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-4">
        <div className="w-6 h-6 border-2 border-muted border-t-primary rounded-full animate-spin mx-auto" />
        <p className="text-muted-foreground">正在跳转到 {provider} 登录...</p>
      </div>
    </div>
  )
}

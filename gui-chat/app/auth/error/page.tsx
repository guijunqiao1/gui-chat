'use client'

/**
 * Auth Error Page - 认证错误页面
 *
 * 弹窗内发生错误时只通知父窗口停止 loading，不自动关闭窗口，
 * 让用户能看到具体错误码，避免"窗口一闪就没了"无法排查。
 */

import { useSearchParams } from 'next/navigation'
import { useEffect, useRef } from 'react'

export default function AuthErrorPage() {
  const searchParams = useSearchParams()
  const error = searchParams.get('error')
  const notified = useRef(false)

  useEffect(() => {
    if (notified.current) return
    notified.current = true

    if (typeof window !== 'undefined' && window.opener) {
      try {
        window.opener.postMessage({ type: 'oauth-cancelled', error }, window.location.origin)
      } catch {
        // opener 可能已关闭
      }
    }
  }, [error])

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-4 max-w-md px-4">
        <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center mx-auto">
          <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        <h1 className="text-xl font-medium text-foreground">
          {error === 'access_denied' ? '登录已取消' : '登录失败'}
        </h1>
        <p className="text-muted-foreground">
          {error === 'access_denied' && '你取消了登录授权'}
          {error === 'OAuthAccountNotLinked' && '该邮箱已被其他登录方式使用'}
          {error === 'Configuration' && '服务配置错误，请联系管理员（OAuth 凭据可能未配置）'}
          {error === 'AccessDenied' && '访问被拒绝'}
          {error === 'Verification' && '验证链接已过期或无效'}
          {error === 'OAuthSignin' && '发起第三方登录失败，请检查 OAuth 凭据与回调地址'}
          {error === 'OAuthCallback' && '第三方回调校验失败，请检查 NEXTAUTH_URL 与回调地址'}
          {!error && '发生未知错误'}
        </p>
        <p className="text-sm text-muted-foreground">
          错误码：<code className="font-mono text-foreground">{error || 'unknown'}</code>
        </p>
        <button
          onClick={() => window.close()}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
        >
          关闭窗口
        </button>
      </div>
    </div>
  )
}

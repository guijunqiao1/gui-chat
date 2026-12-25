'use client'

/**
 * Auth SignIn Page - NextAuth 自定义登录页 / 错误落点
 *
 * 弹窗 OAuth 流程中，这个页面只应该在"用户主动取消"时被命中并关闭。
 * 配置错误、OAuthSignin / OAuthCallback 等服务端错误必须留在页面上展示原因，
 * 否则弹窗会无声消失，用户看不到任何提示，也无法排查。
 */

import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

// 这些属于用户主动取消或可预期的拒绝，允许直接关闭弹窗
const CANCEL_ERRORS = ['access_denied', 'OAuthAccountNotLinked', 'AccessDenied']

export default function AuthSignInPage() {
  const searchParams = useSearchParams()
  const [isClosing, setIsClosing] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return

    const callbackUrl = searchParams.get('callbackUrl')
    const error = searchParams.get('error')
    const isOAuthPopup = sessionStorage.getItem('oauth-popup') === 'true'
    const inPopup = isOAuthPopup || !!window.opener

    // 非弹窗访问 /auth/signin：保持原有重定向行为
    if (!inPopup) {
      if (!callbackUrl && !error) {
        window.location.href = '/'
      }
      return
    }

    sessionStorage.removeItem('oauth-popup')

    const notifyParent = () => {
      try {
        window.opener?.postMessage(
          { type: 'oauth-cancelled', error: error || 'cancelled' },
          window.location.origin
        )
      } catch {
        // opener 可能已关闭
      }
    }

    // 用户取消授权：通知父窗口并关闭
    if (error && CANCEL_ERRORS.includes(error)) {
      setIsClosing(true)
      notifyParent()
      window.close()
      return
    }

    // 服务端 / 配置错误：通知父窗口停止 loading，但保留窗口展示原因
    if (error) {
      notifyParent()
      setAuthError(error)
      return
    }

    // 无 error 的异常落点：同样保留窗口，避免静默关闭
    notifyParent()
    setAuthError('unknown')
  }, [searchParams])

  if (isClosing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="w-6 h-6 border-2 border-muted border-t-primary rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">正在关闭...</p>
        </div>
      </div>
    )
  }

  if (authError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4 max-w-md px-6">
          <h1 className="text-xl font-medium text-foreground">登录未完成</h1>
          <p className="text-muted-foreground">
            错误码：<code className="font-mono text-foreground">{authError}</code>
          </p>
          <p className="text-sm text-muted-foreground">
            常见原因：OAuth 凭据未配置或为空、第三方回调地址不匹配、
            NEXTAUTH_URL 与当前访问地址不一致。请把错误码发给管理员。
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

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-4">
        <div className="w-6 h-6 border-2 border-muted border-t-primary rounded-full animate-spin mx-auto" />
        <p className="text-muted-foreground">正在跳转...</p>
      </div>
    </div>
  )
}

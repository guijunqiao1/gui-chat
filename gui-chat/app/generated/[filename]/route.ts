/**
 * 本地生成图片的访问路由
 *
 * GET /generated/:filename
 *
 * 图片是运行期写入磁盘的，而 Next.js 生产模式只在进程启动时扫描一次 public 目录
 * （把文件列表缓存在内存里），运行期新增的文件不会被 public 静态服务识别，
 * 直接请求会返回 404。因此这里改为路由处理器按请求实时读取存储目录。
 */

import { createReadStream } from 'fs'
import { stat } from 'fs/promises'
import { Readable } from 'stream'
import path from 'path'
import { resolveStorageDir } from '@/server/services/image/storage'

/** 每次请求都从磁盘读取，禁止构建期预渲染 */
export const dynamic = 'force-dynamic'

/** 只允许 generateFilename() 产出的文件名，杜绝路径穿越 */
const FILENAME_PATTERN = /^[\w-]+\.(png|jpe?g|webp|gif)$/i

const CONTENT_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params

  if (!FILENAME_PATTERN.test(filename)) {
    return new Response('Not Found', { status: 404 })
  }

  const filepath = path.join(resolveStorageDir(), filename)

  try {
    const fileStat = await stat(filepath)
    if (!fileStat.isFile()) {
      return new Response('Not Found', { status: 404 })
    }

    const stream = Readable.toWeb(createReadStream(filepath)) as unknown as ReadableStream

    return new Response(stream, {
      headers: {
        'Content-Type': CONTENT_TYPES[path.extname(filename).toLowerCase()] ?? 'application/octet-stream',
        'Content-Length': String(fileStat.size),
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch {
    return new Response('Not Found', { status: 404 })
  }
}

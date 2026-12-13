// 两种构建共享资源入口。便携版只在第一次使用时解码，并为战斗和缩略图复用同一 URL。
const cached = new Map<number, string>()

export function stageImage(index: number) {
  if (import.meta.env.MODE !== 'portable') return './art/' + index + '.png'
  const existing = cached.get(index)
  if (existing) return existing

  const source = document.getElementById('stage-png-' + index)
  if (!source?.textContent) throw new Error('找不到内嵌场景 ' + index)
  const raw = atob(source.textContent)
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  const url = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }))
  cached.set(index, url)
  source.remove()
  return url
}

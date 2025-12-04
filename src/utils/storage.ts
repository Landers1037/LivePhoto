import type { ParticleConfig } from '../types'

const KEY_CONFIG = 'live-photo-config'
const KEY_IMAGE = 'live-photo-image'

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

async function base64ToBlob(base64: string): Promise<Blob> {
  const res = await fetch(base64)
  return await res.blob()
}

export async function saveImageBlob(blob: Blob) {
  try {
    const base64 = await blobToBase64(blob)
    localStorage.setItem(KEY_IMAGE, base64)
  } catch (e) {
    console.error('Failed to save image to localStorage', e)
    throw e
  }
}

export async function loadImageBlob(): Promise<Blob | null> {
  const base64 = localStorage.getItem(KEY_IMAGE)
  if (!base64) return null
  try {
    return await base64ToBlob(base64)
  } catch (e) {
    console.error('Failed to load image from localStorage', e)
    return null
  }
}

export async function clearImageBlob() {
  localStorage.removeItem(KEY_IMAGE)
}

export async function saveConfig(cfg: ParticleConfig) {
  localStorage.setItem(KEY_CONFIG, JSON.stringify(cfg))
}

export async function loadConfig(): Promise<ParticleConfig | null> {
  const str = localStorage.getItem(KEY_CONFIG)
  if (!str) return null
  try {
    return JSON.parse(str) as ParticleConfig
  } catch {
    return null
  }
}

export async function saveAllState(cfg: ParticleConfig, blob: Blob | null) {
  try {
    localStorage.setItem(KEY_CONFIG, JSON.stringify(cfg))
    if (blob) {
      const base64 = await blobToBase64(blob)
      localStorage.setItem(KEY_IMAGE, base64)
    } else {
      // Maybe user wants to keep existing image if blob is null? 
      // But usually saveAllState implies saving current state. 
      // If current state has no image, we might want to clear it or keep it?
      // Looking at previous usage: saveAllState(cfgRef.current, b ?? null)
      // If b is null, it means no image is currently loaded/selected.
      // However, if we just cleared it, we should probably clear storage too?
      // But let's follow previous logic: if blob is provided, save it.
      // If blob is explicitly null, maybe we shouldn't overwrite with nothing unless intended?
      // In the previous implementation: if (blob) entries.push(...)
      // So if blob is null, it didn't update the image in IDB.
      // We will follow the same pattern.
    }
    
    window.dispatchEvent(new CustomEvent('notify', { detail: { type: 'success', text: '保存成功' } }))
  } catch (err: any) {
    // localStorage quota exceeded is a common error here
    let msg = err?.message ?? err
    if (err?.name === 'QuotaExceededError' || err?.code === 22) {
      msg = '存储空间不足，图片可能过大'
    }
    window.dispatchEvent(new CustomEvent('notify', { detail: { type: 'error', text: `保存失败: ${msg}` } }))
  }
}

export async function loadAllState(): Promise<{ cfg: ParticleConfig | null; blob: Blob | null }> {
  const cfg = await loadConfig()
  const blob = await loadImageBlob()
  return { cfg, blob }
}

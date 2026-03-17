// src/utils/audioDecoder.js
// RDS file format handler
// .rds files = renamed/encoded audio files (MP3/AAC with custom header)
// This decoder strips the custom header and returns a playable Blob URL

const RDS_MAGIC  = 'RDS1'   // First 4 bytes of a valid .rds file
const HEADER_LEN = 128       // Fixed header size in bytes
const XOR_KEY    = 0x5A      // Simple XOR obfuscation key

/**
 * Decode a base64-encoded .rds file and return an object URL
 * @param {string} base64Data - base64 string from electron IPC
 * @returns {{ url: string|null, mimeType: string, error: string|null }}
 */
export function decodeRDS(base64Data) {
  if (!base64Data) return { url: null, mimeType: '', error: 'No data provided' }

  try {
    // Convert base64 → Uint8Array
    const binary = atob(base64Data)
    const bytes  = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)

    // Validate magic header
    const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3])
    if (magic !== RDS_MAGIC) {
      // Fallback: treat as raw MP3 (for dev/testing with real audio files)
      const blob = new Blob([bytes], { type: 'audio/mpeg' })
      return { url: URL.createObjectURL(blob), mimeType: 'audio/mpeg', error: null }
    }

    // Read header metadata (bytes 4–127)
    // Byte 4: audio format (0=MP3, 1=AAC, 2=OGG)
    const fmtByte = bytes[4]
    const mimeMap = { 0: 'audio/mpeg', 1: 'audio/aac', 2: 'audio/ogg' }
    const mimeType = mimeMap[fmtByte] || 'audio/mpeg'

    // Bytes 8–11: original file size (big-endian uint32)
    const origSize = (bytes[8] << 24) | (bytes[9] << 16) | (bytes[10] << 8) | bytes[11]

    // Extract audio payload (after header) and deobfuscate
    const payload = bytes.slice(HEADER_LEN, HEADER_LEN + (origSize || undefined))
    const decoded = new Uint8Array(payload.length)
    for (let i = 0; i < payload.length; i++) {
      decoded[i] = payload[i] ^ XOR_KEY
    }

    const blob = new Blob([decoded], { type: mimeType })
    return { url: URL.createObjectURL(blob), mimeType, error: null }
  } catch (err) {
    return { url: null, mimeType: '', error: err.message }
  }
}

/**
 * Encode a regular audio file into .rds format
 * Used by the admin ingestion tool
 * @param {ArrayBuffer} audioBuffer - raw audio bytes
 * @param {string} mimeType - e.g. 'audio/mpeg'
 * @returns {Uint8Array} - .rds file bytes
 */
export function encodeToRDS(audioBuffer, mimeType = 'audio/mpeg') {
  const fmtMap = { 'audio/mpeg': 0, 'audio/aac': 1, 'audio/ogg': 2 }
  const fmtByte = fmtMap[mimeType] ?? 0

  const src = new Uint8Array(audioBuffer)
  const header = new Uint8Array(HEADER_LEN)

  // Magic
  header[0] = RDS_MAGIC.charCodeAt(0)
  header[1] = RDS_MAGIC.charCodeAt(1)
  header[2] = RDS_MAGIC.charCodeAt(2)
  header[3] = RDS_MAGIC.charCodeAt(3)

  // Format byte
  header[4] = fmtByte

  // Original size (big-endian)
  header[8]  = (src.length >> 24) & 0xff
  header[9]  = (src.length >> 16) & 0xff
  header[10] = (src.length >> 8)  & 0xff
  header[11] =  src.length        & 0xff

  // Obfuscate payload
  const payload = new Uint8Array(src.length)
  for (let i = 0; i < src.length; i++) payload[i] = src[i] ^ XOR_KEY

  // Combine header + payload
  const out = new Uint8Array(HEADER_LEN + payload.length)
  out.set(header, 0)
  out.set(payload, HEADER_LEN)
  return out
}

/**
 * Revoke a previously created object URL to free memory
 */
export function revokeURL(url) {
  if (url && url.startsWith('blob:')) URL.revokeObjectURL(url)
}

/**
 * Converts raw 16-bit 24kHz Mono PCM base64 string from Gemini TTS to a standard WAV base64 string.
 * Automatically skips conversion if the data already contains a valid WAV/MP3/OGG container header.
 */
export function pcmToWav(pcmBase64: string): string {
  if (!pcmBase64) return pcmBase64;
  if (pcmBase64.startsWith('data:audio/')) return pcmBase64;

  try {
    const binaryString = window.atob(pcmBase64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    // Check if data already contains a WAV header ("RIFF")
    if (len >= 4 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
      return pcmBase64;
    }

    // Check if data is MP3 ("ID3" or MP3 sync frame 0xFFE0 / 0xFFF0)
    if ((len >= 3 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
        (len >= 2 && bytes[0] === 0xFF && (bytes[1] & 0xE0) === 0xE0)) {
      return pcmBase64;
    }

    // Check if data is OGG ("OggS")
    if (len >= 4 && bytes[0] === 0x4F && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53) {
      return pcmBase64;
    }

    const buffer = new ArrayBuffer(44 + len);
    const view = new DataView(buffer);

    // Write WAV header
    // "RIFF"
    view.setUint8(0, 0x52); // R
    view.setUint8(1, 0x49); // I
    view.setUint8(2, 0x46); // F
    view.setUint8(3, 0x46); // F
    // file length
    view.setUint32(4, 36 + len, true);
    // "WAVE"
    view.setUint8(8, 0x57); // W
    view.setUint8(9, 0x41); // A
    view.setUint8(10, 0x56); // V
    view.setUint8(11, 0x45); // E
    // "fmt "
    view.setUint8(12, 0x66); // f
    view.setUint8(13, 0x6d); // m
    view.setUint8(14, 0x74); // t
    view.setUint8(15, 0x20); // ' '
    // chunk length
    view.setUint32(16, 16, true);
    // sample format (1 = raw PCM)
    view.setUint16(20, 1, true);
    // channel count (1 = Mono)
    view.setUint16(22, 1, true);
    // sample rate (24000)
    view.setUint32(24, 24000, true);
    // byte rate (24000 * 2 = 48000)
    view.setUint32(28, 48000, true);
    // block align (2)
    view.setUint16(32, 2, true);
    // bits per sample (16)
    view.setUint16(34, 16, true);
    // "data"
    view.setUint8(36, 0x64); // d
    view.setUint8(37, 0x61); // a
    view.setUint8(38, 0x74); // t
    view.setUint8(39, 0x61); // a
    // chunk length
    view.setUint32(40, len, true);

    // Write PCM data
    const outputBytes = new Uint8Array(buffer);
    outputBytes.set(bytes, 44);

    // Convert back to base64
    let binary = '';
    const outputLen = outputBytes.byteLength;
    for (let i = 0; i < outputLen; i++) {
      binary += String.fromCharCode(outputBytes[i]);
    }
    return window.btoa(binary);
  } catch (e) {
    console.error("pcmToWav conversion error:", e);
    return pcmBase64;
  }
}

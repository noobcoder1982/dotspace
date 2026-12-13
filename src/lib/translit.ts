// Devanagari (Hindi) and Gurmukhi (Punjabi) to Hinglish / Romanized transliterator

const DEVA_VOWELS: Record<string, string> = {
  अ: 'a', आ: 'aa', इ: 'i', ई: 'ee', उ: 'u', ऊ: 'oo', ऋ: 'ri',
  ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o',
}

const DEVA_MATRAS: Record<string, string> = {
  'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o',
}

const DEVA_CONS: Record<string, string> = {
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'ng',
  च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n',
  ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n',
  त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n',
  प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm',
  य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h',
  ळ: 'l',
  'क़': 'q', 'ख़': 'kh', 'ग़': 'gh', 'ज़': 'z', 'ड़': 'd', 'ढ़': 'dh', 'फ़': 'f', 'य़': 'y',
}

const GURM_VOWELS: Record<string, string> = {
  ਅ: 'a', ਆ: 'aa', ਇ: 'i', ਈ: 'ee', ਉ: 'u', ਊ: 'oo',
  ਏ: 'e', ਐ: 'ai', ਓ: 'o', ਔ: 'au',
}

const GURM_MATRAS: Record<string, string> = {
  'ਾ': 'aa', 'ਿ': 'i', 'ੀ': 'ee', 'ੁ': 'u', 'ੂ': 'oo',
  'ੇ': 'e', 'ੈ': 'ai', 'ੋ': 'o', 'ੌ': 'au',
}

const GURM_CONS: Record<string, string> = {
  ਕ: 'k', ਖ: 'kh', ਗ: 'g', ਘ: 'gh', ਙ: 'ng',
  ਚ: 'ch', ਛ: 'chh', ਜ: 'j', ਝ: 'jh', ਞ: 'n',
  ਟ: 't', ਠ: 'th', ਡ: 'd', ਢ: 'dh', ਣ: 'n',
  ਤ: 't', ਥ: 'th', ਦ: 'd', ਧ: 'dh', ਨ: 'n',
  ਪ: 'p', ਫ: 'ph', ਬ: 'b', ਭ: 'bh', ਮ: 'm',
  ਯ: 'y', ਰ: 'r', ਲ: 'l', ਵ: 'v', ੜ: 'r',
  ਸ: 's', ਹ: 'h', ਸ਼: 'sh', ਖ਼: 'kh', ਗ਼: 'gh', ਜ਼: 'z', ਫ਼: 'f', ਲ਼: 'l',
}

export function hasIndicScript(text: string): boolean {
  return /[\u0900-\u097F\u0A00-\u0A7F]/.test(text)
}

function translitWord(word: string): string {
  let out = ''
  const chars = Array.from(word)
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    const next = chars[i + 1]
    const pair = next === '\u093C' || next === '\u0A3C' ? ch + next : ch
    if (pair.length === 2) i++

    if (DEVA_VOWELS[pair]) {
      out += DEVA_VOWELS[pair]
      continue
    }
    if (GURM_VOWELS[pair]) {
      out += GURM_VOWELS[pair]
      continue
    }

    const cons = DEVA_CONS[pair] ?? GURM_CONS[pair]
    if (cons) {
      const after = chars[i + 1]
      if (after === '\u094D' || after === '\u0A4D') {
        // Virama / halant suppresses inherent 'a'
        out += cons
        i++
      } else if (after && (DEVA_MATRAS[after] || GURM_MATRAS[after])) {
        out += cons + (DEVA_MATRAS[after] ?? GURM_MATRAS[after])
        i++
      } else {
        // Schwa deletion at word end unless single-consonant word or followed by nasalization
        const isLast = i === chars.length - 1
        out += isLast && out.length > 0 ? cons : `${cons}a`
      }
      continue
    }

    if (ch === '\u0902' || ch === '\u0901' || ch === '\u0A02' || ch === '\u0A70') {
      out += 'n'
      continue
    }
    if (ch === '\u0A71') {
      // Gurmukhi addak doubles next consonant
      const n = chars[i + 1]
      const nc = n ? GURM_CONS[n] : undefined
      if (nc) out += nc[0]
      continue
    }
    if (ch === '\u0903') {
      out += 'h'
      continue
    }
    if (ch === '।' || ch === '॥') {
      out += '.'
      continue
    }
    out += ch
  }
  return out
}

export function toHinglish(text: string): string {
  if (!hasIndicScript(text)) return text
  return text.split(/(\s+)/).map((part) => (/\s+/.test(part) ? part : translitWord(part))).join('')
}

(() => {
  const api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome
  if (!api?.runtime?.onMessage) return

  function getMediaElement() {
    const els = Array.from(document.querySelectorAll('video, audio'))
    return els.find((el) => !el.paused && el.duration > 0) || els.find((el) => el.duration > 0) || els[0] || null
  }

  function parseClock(text) {
    const m = String(text || '').trim().match(/^(-?)(\d+):(\d{2})(?::(\d{2}))?$/)
    if (!m) return null
    const secs = m[4] ? Number(m[2]) * 3600 + Number(m[3]) * 60 + Number(m[4]) : Number(m[2]) * 60 + Number(m[3])
    return Number.isFinite(secs) ? secs : null
  }

  function isVolumeSlider(el) {
    const attrs = [
      el.getAttribute('aria-label'),
      el.getAttribute('title'),
      el.getAttribute('name'),
      el.id,
      typeof el.className === 'string' ? el.className : '',
      el.parentElement?.getAttribute('aria-label'),
      el.parentElement?.className,
    ]
      .filter(Boolean)
      .join(' ')
    return /vol(ume)?|mute|gain/i.test(attrs)
  }

  function findSeekSlider() {
    const all = Array.from(document.querySelectorAll('[role="slider"], input[type="range"]')).filter((el) => !isVolumeSlider(el))
    if (!all.length) return null
    const explicit = all.find((el) => {
      const s = [el.getAttribute('aria-label'), el.getAttribute('title'), el.id, typeof el.className === 'string' ? el.className : '']
        .filter(Boolean)
        .join(' ')
      return /seek|progress|time|scrubber|track/i.test(s)
    })
    if (explicit) return explicit
    // Pick the widest horizontal slider (seek bars are much wider than volume bars)
    let best = null
    let bestW = 0
    for (const el of all) {
      const r = el.getBoundingClientRect()
      if (r.width > bestW && r.width >= r.height * 2) {
        bestW = r.width
        best = el
      }
    }
    return best || all[0]
  }

  function readDomTimeline() {
    const slider = findSeekSlider()
    if (slider) {
      const val = Number(slider.getAttribute('aria-valuenow') ?? slider.value)
      const max = Number(slider.getAttribute('aria-valuemax') ?? slider.max)
      const w = slider.getBoundingClientRect().width
      // Ignore 0..1 or 0..100 sliders that look like narrow volume controls
      if (Number.isFinite(max) && max > 1 && !((max === 100 || max === 1) && w > 0 && w < 140)) {
        const isMs = max > 36000
        return {
          position: isMs ? val / 1000 : val,
          duration: isMs ? max / 1000 : max,
          slider,
        }
      }
    }

    // Fallback: scan short mm:ss / hh:mm:ss text nodes near the bottom player bar
    const candidates = Array.from(document.querySelectorAll('span, div, time'))
      .filter((el) => el.children.length === 0 && el.textContent && el.textContent.trim().length <= 10)
      .map((el) => ({ el, secs: parseClock(el.textContent), neg: el.textContent.trim().startsWith('-') }))
      .filter((x) => x.secs !== null)

    if (candidates.length >= 2) {
      const pos = candidates[0].secs ?? 0
      const second = candidates[1]
      const dur = second.neg ? pos + (second.secs ?? 0) : second.secs ?? 0
      if (dur > 0) return { position: pos, duration: dur, slider }
    }
    return { position: 0, duration: 0, slider: null }
  }

  function detectPlaying(media) {
    if (media && Number.isFinite(media.duration) && media.duration > 0) {
      return !media.paused
    }
    const pauseBtn = document.querySelector(
      '#play-pause-button[aria-label*="Pause" i], #play-pause-button[title*="Pause" i], button[aria-label*="Pause" i], button[title*="Pause" i]',
    )
    if (pauseBtn) return true
    const playBtn = document.querySelector(
      '#play-pause-button[aria-label*="Play" i], #play-pause-button[title*="Play" i], button[aria-label="Play" i], button[title="Play" i]',
    )
    if (playBtn) return false
    return navigator.mediaSession?.playbackState === 'playing'
  }

  function readPlayback() {
    const media = getMediaElement()
    const ms = navigator.mediaSession?.metadata
    let title = ms?.title?.trim() || ''
    let artist = ms?.artist?.trim() || ''
    let album = ms?.album?.trim() || ''
    const artwork = ms?.artwork
    let imageUrl = Array.isArray(artwork) && artwork.length > 0 ? artwork[artwork.length - 1]?.src || artwork[0]?.src || null : null

    if (!title && location.hostname === 'music.youtube.com') {
      const titleEl = document.querySelector('ytmusic-player-bar .title')
      const bylineEl = document.querySelector('ytmusic-player-bar .byline')
      title = titleEl?.textContent?.trim() || ''
      const byline = bylineEl?.textContent?.trim() || ''
      if (byline && !artist) {
        const parts = byline.split('•').map((s) => s.trim()).filter(Boolean)
        artist = parts[0] || ''
        if (!album && parts[1] && !/^\d{4}$/.test(parts[1])) album = parts[1]
      }
      if (!imageUrl) {
        const img = document.querySelector('ytmusic-player-bar img.image')
        if (img?.src && !img.src.startsWith('data:image/gif')) imageUrl = img.src
      }
    }

    const active = Boolean(title || artist)
    const domTl = (!media || !media.duration) ? readDomTimeline() : null
    const duration = media && Number.isFinite(media.duration) && media.duration > 0 ? media.duration : domTl?.duration || 0
    const position = media && Number.isFinite(media.currentTime) && media.duration > 0 ? media.currentTime : domTl?.position || 0
    const playing = detectPlaying(media)

    return {
      active,
      title,
      artist: artist || (location.hostname === 'music.youtube.com' ? 'YouTube Music' : 'BitChord'),
      album: album || (location.hostname === 'music.youtube.com' ? 'YouTube Music' : 'BitChord'),
      playing,
      position,
      duration,
      imageUrl,
    }
  }

  function clickFirst(selectors) {
    for (const sel of selectors) {
      const el = document.querySelector(sel)
      if (el) {
        el.click()
        return true
      }
    }
    return false
  }

  function seekDomSlider(time) {
    const tl = readDomTimeline()
    const slider = tl.slider
    if (!slider || !tl.duration) return
    const ratio = Math.max(0, Math.min(1, time / tl.duration))
    if (slider.tagName === 'INPUT') {
      const max = Number(slider.max) || tl.duration
      const nativeSet = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      nativeSet?.call(slider, String(ratio * max))
      slider.dispatchEvent(new Event('input', { bubbles: true }))
      slider.dispatchEvent(new Event('change', { bubbles: true }))
      return
    }
    const r = slider.getBoundingClientRect()
    if (r.width > 0) {
      const clientX = r.left + r.width * ratio
      const clientY = r.top + r.height / 2
      slider.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX, clientY }))
      slider.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX, clientY }))
      slider.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX, clientY }))
      slider.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX, clientY }))
      slider.click()
    }
  }

  function runControl(action, time) {
    const media = getMediaElement()
    if (action === 'toggle') {
      if (
        !clickFirst([
          '#play-pause-button',
          '.play-pause-button',
          'button[aria-label*="Pause" i]',
          'button[aria-label*="Play" i]',
          '[aria-label="Play"]',
          '[aria-label="Pause"]',
        ])
      ) {
        if (media) media.paused ? media.play().catch(() => {}) : media.pause()
      }
    } else if (action === 'next') {
      clickFirst([
        '.next-button',
        'button[aria-label*="Next" i]',
        'button[title*="Next" i]',
        '[aria-label="Next"]',
        '[aria-label="Next song"]',
      ])
    } else if (action === 'prev') {
      clickFirst([
        '.previous-button',
        'button[aria-label*="Previous" i]',
        'button[title*="Previous" i]',
        '[aria-label="Previous"]',
        '[aria-label="Previous song"]',
      ])
    } else if (action === 'seek' && typeof time === 'number') {
      if (media && Number.isFinite(media.duration) && media.duration > 0) {
        media.currentTime = Math.max(0, Math.min(media.duration, time))
      } else {
        seekDomSlider(time)
      }
    }
    return readPlayback()
  }

  function readYouTubeWatch() {
    if (location.hostname !== 'www.youtube.com' || !location.pathname.startsWith('/watch')) {
      return { active: false }
    }
    const videoId = new URLSearchParams(location.search).get('v') || ''
    if (!videoId) return { active: false }
    const video = document.querySelector('video.html5-main-video') || getMediaElement()
    const title =
      document.querySelector('h1.ytd-watch-metadata yt-formatted-string, #title h1 yt-formatted-string')?.textContent?.trim() ||
      document.title.replace(/\s*-\s*YouTube\s*$/, '').trim()
    const channel =
      document.querySelector('#owner #channel-name a, ytd-video-owner-renderer #channel-name a')?.textContent?.trim() || 'YouTube'

    const upNext = []
    const cards = document.querySelectorAll('ytd-compact-video-renderer')
    for (const c of cards) {
      if (upNext.length >= 8) break
      const href = c.querySelector('a#thumbnail')?.getAttribute('href') || ''
      const m = href.match(/[?&]v=([a-zA-Z0-9_-]{6,})/)
      if (!m) continue
      const vid = m[1]
      const vTitle = c.querySelector('#video-title')?.textContent?.trim() || ''
      if (!vTitle) continue
      const vChan = c.querySelector('#channel-name #text, .ytd-channel-name')?.textContent?.trim() || 'YouTube'
      const dur = c.querySelector('ytd-thumbnail-overlay-time-status-renderer #text')?.textContent?.trim() || ''
      upNext.push({
        videoId: vid,
        title: vTitle,
        channel: vChan,
        duration: dur,
        thumbnail: `https://i.ytimg.com/vi/${vid}/mqdefault.jpg`,
      })
    }

    return {
      active: true,
      videoId,
      title,
      channel,
      currentTime: video && Number.isFinite(video.currentTime) ? Math.floor(video.currentTime) : 0,
      duration: video && Number.isFinite(video.duration) ? Math.floor(video.duration) : 0,
      paused: video ? video.paused : false,
      upNext,
    }
  }

  api.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || typeof msg !== 'object') return
    if (msg.type === 'dotspace:get-playback') {
      sendResponse(readPlayback())
      return
    }
    if (msg.type === 'dotspace:control') {
      sendResponse(runControl(msg.action, msg.time))
      return
    }
    if (msg.type === 'dotspace:get-youtube') {
      sendResponse(readYouTubeWatch())
    }
  })
})()

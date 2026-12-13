(() => {
  const api = globalThis.browser?.runtime?.id ? globalThis.browser : globalThis.chrome

  async function installYouTubeEmbedRule() {
    if (!api?.declarativeNetRequest?.updateDynamicRules) return
    try {
      await api.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [901, 902],
        addRules: [
          {
            id: 901,
            priority: 1,
            action: {
              type: 'modifyHeaders',
              requestHeaders: [
                { header: 'Referer', operation: 'set', value: 'https://www.youtube.com/' },
                { header: 'Origin', operation: 'set', value: 'https://www.youtube.com' },
              ],
            },
            condition: {
              urlFilter: '||www.youtube.com/embed/',
              resourceTypes: ['sub_frame', 'xmlhttprequest'],
            },
          },
          {
            id: 902,
            priority: 1,
            action: {
              type: 'modifyHeaders',
              requestHeaders: [
                { header: 'Referer', operation: 'set', value: 'https://www.youtube.com/' },
                { header: 'Origin', operation: 'set', value: 'https://www.youtube.com' },
              ],
            },
            condition: {
              urlFilter: '||www.youtube-nocookie.com/embed/',
              resourceTypes: ['sub_frame', 'xmlhttprequest'],
            },
          },
        ],
      })
    } catch {}
  }

  api?.runtime?.onInstalled?.addListener(() => installYouTubeEmbedRule())
  api?.runtime?.onStartup?.addListener(() => installYouTubeEmbedRule())
  installYouTubeEmbedRule()

  if (!api?.action?.onClicked) return

  api.action.onClicked.addListener(async () => {
    const url = api.runtime.getURL('index.html')
    try {
      const existing = await api.tabs.query({ url })
      if (existing?.length && typeof existing[0].id === 'number') {
        await api.tabs.update(existing[0].id, { active: true })
        if (typeof existing[0].windowId === 'number') {
          await api.windows?.update?.(existing[0].windowId, { focused: true })
        }
        return
      }
    } catch {}
    await api.tabs.create({ url })
  })
})()

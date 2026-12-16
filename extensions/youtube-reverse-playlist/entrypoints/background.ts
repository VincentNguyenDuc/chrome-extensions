import type { BackgroundRequest } from '@/utils/messages';

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message: BackgroundRequest, sender) => {
    const tabId = sender.tab?.id;
    if (message.type !== 'set-badge' || tabId === undefined) return;
    void browser.action.setBadgeBackgroundColor({ tabId, color: '#cc0000' });
    void browser.action.setBadgeText({ tabId, text: message.reversed ? 'REV' : '' });
  });
});

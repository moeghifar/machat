// Discord web (https://discord.com/app). CENSORSHIP ONLY: no reader, no AI button, no draft.
// Discord hashes its class names, so these match the stable prefixes ([class*="name__"]) and ids (message-content-*).
// UNVERIFIED against the live page: while a selector is wrong that part stays UNCENSORED (flip MC.COARSE to cover whole columns).
(function () {
const MC = (globalThis.__machatLib ||= {});
MC.COARSE = false;
const L = 'nav[class*="privateChannels"], nav[class*="container_"][aria-label]';
const C = 'main[class*="chatContent"], [class*="threadSidebar"]';
const T = 'section[class*="title_"]';
const inL = (s) => L.split(', ').map((c) => `${c} ${s}`);
const inC = (s) => C.split(', ').map((c) => `${c} ${s}`);
MC.SEL = {
  blur: {
    names:    { list: [...inL('[class*="name__"]'), ...inL('[class*="overflow_"]')], chat: [...inC('[class*="username_"]'), ...inC('[class*="repliedMessage"] [class*="username"]')] },
    titles:   { list: [], chat: [`${T} h1`, `${T} [class*="titleWrapper"]`] },
    avatars:  { list: inL('[class*="avatar"]'), chat: [...inC('img[class*="avatar"]'), `${T} [class*="avatar"]`] },
    previews: { list: [...inL('[class*="subText"]'), ...inL('[class*="activity"]')], chat: [] },
    messages: { list: [], chat: [...inC('[id^="message-content-"]'), ...inC('[class*="repliedTextContent"]'), ...inC('[class*="embedTitle"]'), ...inC('[class*="embedDescription"]')] },
    media:    { list: [], chat: [...inC('[id^="message-accessories-"] img'), ...inC('[id^="message-accessories-"] video'), ...inC('[class*="stickerAsset"]')] },
  },
  inline: { names: { list: [], chat: [] }, titles: { list: [], chat: [] }, previews: { list: [], chat: [] }, messages: { list: [], chat: inC('[id^="message-content-"] img') } },
  hosts: { list: inL('li').join(', '), chat: inC('li[id^="chat-messages-"]').join(', ') },
  scope: { list: L, chat: C },
  coarse: { list: L.split(', '), chat: ['main[class*="chatContent"]', T] },
};
MC.VERSION_NOTE = 'discord selectors: unverified guesses';
})();

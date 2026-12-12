// Instagram Direct (https://www.instagram.com/direct/inbox/). CENSORSHIP ONLY: no reader, no AI button, no draft.
// Instagram hashes every class name, so these lean on roles and aria labels. UNVERIFIED guesses:
// while a selector is wrong that part stays UNCENSORED (flip MC.COARSE to cover whole columns).
(function () {
const MC = (globalThis.__machatLib ||= {});
MC.COARSE = false;
const L = 'div[aria-label="Thread list"]';
const C = 'div[role="main"]';
MC.SEL = {
  blur: {
    names:    { list: [`${L} [role="button"] span[dir="auto"] > span`], chat: [`${C} [role="row"] h5`, `${C} [role="row"] h6`] },
    titles:   { list: [], chat: [`${C} [role="banner"] h2`, `${C} [role="banner"] span[dir="auto"]`] },
    avatars:  { list: [`${L} img`], chat: [`${C} [role="banner"] img`, `${C} [role="row"] img[alt*="profile" i]`] },
    previews: { list: [`${L} [role="button"] span[dir="auto"] ~ * span`, `${L} [role="button"] div[dir="auto"]`], chat: [] },
    messages: { list: [], chat: [`${C} [role="row"] div[dir="auto"]`, `${C} [role="row"] span[dir="auto"]`] },
    media:    { list: [], chat: [`${C} [role="row"] img:not([alt*="profile" i])`, `${C} [role="row"] video`] },
  },
  inline: { names: { list: [], chat: [] }, titles: { list: [], chat: [] }, previews: { list: [], chat: [] }, messages: { list: [], chat: [] } },
  hosts: { list: `${L} [role="button"]`, chat: `${C} [role="row"]` },
  scope: { list: L, chat: C },
  coarse: { list: [L], chat: [`${C} [role="grid"]`, `${C} [role="banner"]`] },
};
MC.VERSION_NOTE = 'instagram selectors: unverified guesses';
})();

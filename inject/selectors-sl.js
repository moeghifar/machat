// Slack web (https://app.slack.com). CENSORSHIP ONLY: no reader, no AI button, no draft.
// Slack's c-/p- class names are long-stable, but these were NOT checked against a live workspace:
// while a selector is wrong that part stays UNCENSORED (flip MC.COARSE to cover whole columns).
(function () {
const MC = (globalThis.__machatLib ||= {});
MC.COARSE = false;
const L = '.p-channel_sidebar';
const C = '.p-workspace__primary_view, .p-flexpane';
const inL = (s) => [`${L} ${s}`];
const inC = (s) => C.split(', ').map((c) => `${c} ${s}`);
MC.SEL = {
  blur: {
    names:    { list: inL('.p-channel_sidebar__name'), chat: [...inC('.c-message__sender_button'), ...inC('.c-message__sender')] },
    titles:   { list: [], chat: ['.p-view_header__channel_title', '.p-view_header__member_name', '.p-view_header__text'] },
    avatars:  { list: [...inL('.c-avatar'), ...inL('.p-channel_sidebar__avatar')], chat: [...inC('.c-message_kit__avatar'), '.p-view_header .c-avatar'] },
    previews: { list: [], chat: [] }, // Slack's sidebar shows no message previews
    messages: { list: [], chat: [...inC('.c-message_kit__blocks'), ...inC('.c-message__body'), ...inC('.c-message_attachment__body')] },
    media:    { list: [], chat: [...inC('.c-message_kit__file img'), ...inC('.c-message_kit__file video'), ...inC('.p-file_image_thumbnail__wrapper img'), ...inC('.c-message_attachment__image')] },
  },
  inline: { names: { list: inL('.c-emoji'), chat: [] }, titles: { list: [], chat: [] }, previews: { list: [], chat: [] }, messages: { list: [], chat: inC('.c-message_kit__blocks .c-emoji') } },
  hosts: { list: inL('.p-channel_sidebar__channel').join(', '), chat: inC('.c-virtual_list__item').join(', ') },
  scope: { list: L, chat: C },
  coarse: { list: [L], chat: ['.p-workspace__primary_view', '.p-flexpane'] },
};
MC.VERSION_NOTE = 'slack selectors: from Slack class names, not checked on a live workspace';
})();

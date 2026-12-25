// FlipFile extension: opens the resizer in a tab, from the toolbar button or by right-clicking an image.
const MENU_ID = 'flipfile-resize-image';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: 'Resize this image with FlipFile',
    contexts: ['image'],
  });
});

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId !== MENU_ID || !info.srcUrl) return;
  const url = chrome.runtime.getURL('tool.html') + '?src=' + encodeURIComponent(info.srcUrl);
  chrome.tabs.create({ url });
});

chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL('tool.html') });
});

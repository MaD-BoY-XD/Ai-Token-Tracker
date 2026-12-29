chrome.runtime.onMessage.addListener(m => {
  if (m.at) chrome.alarms.create(m.site, { when: m.at });
  else chrome.alarms.clear(m.site);
});
chrome.alarms.onAlarm.addListener(a => chrome.notifications.create({
  type: 'basic', iconUrl: 'icon.png', title: `${a.name} is back!`,
  message: 'Your 5-hour token estimate has reset.'
}));

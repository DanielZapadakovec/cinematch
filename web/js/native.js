/*
 * Thin wrapper around Capacitor plugins. In a browser every call is a no-op
 * (or a web fallback), inside the Android/iOS app it uses the native plugin.
 * Plugins used (installed by package.json): App, Haptics, StatusBar, SplashScreen, Share,
 * Filesystem (share images), LocalNotifications (reminders).
 */
window.Native = (() => {
  const C = window.Capacitor;
  const native = !!(C && C.isNativePlatform && C.isNativePlatform());
  const P = (C && C.Plugins) || {};
  const safe = f => { try { const r = f(); if (r && r.catch) r.catch(() => {}); } catch (e) {} };
  return {
    native,
    platform: native ? C.getPlatform() : 'web',
    haptic(style = 'LIGHT') { safe(() => P.Haptics ? P.Haptics.impact({ style }) : (navigator.vibrate && navigator.vibrate(style === 'HEAVY' ? 18 : 8))); },
    onBack(fn) { if (P.App) P.App.addListener('backButton', fn); },
    exit() { safe(() => P.App && P.App.exitApp()); },
    statusBar() {
      if (!P.StatusBar) return;
      safe(() => P.StatusBar.setOverlaysWebView({ overlay: false }));
      safe(() => P.StatusBar.setBackgroundColor({ color: '#03071E' }));
      safe(() => P.StatusBar.setStyle({ style: 'DARK' }));
    },
    hideSplash() { safe(() => P.SplashScreen && P.SplashScreen.hide()); },
    /* share an image (data URL) with text: Android share sheet in the app, Web Share in browsers */
    async shareFile({ title, text, url, dataUrl, name }) {
      if (native && P.Share) {
        let files;
        if (dataUrl && P.Filesystem) {
          const r = await P.Filesystem.writeFile({ path: name || 'cinematch.png', data: dataUrl.split(',')[1], directory: 'CACHE' });
          files = [r.uri];
        }
        return P.Share.share({ title, text, url, files, dialogTitle: 'Share' });
      }
      if (navigator.share) {
        if (dataUrl && navigator.canShare) {
          const blob = await (await fetch(dataUrl)).blob(), file = new File([blob], name || 'cinematch.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) return navigator.share({ title, text: text + (url ? ' ' + url : ''), files: [file] });
        }
        return navigator.share({ title, text, url });
      }
      throw new Error('no share');
    },
    canNotify: () => native && !!P.LocalNotifications,
    async notifyPermission() {
      if (!P.LocalNotifications) return false;
      let st = await P.LocalNotifications.checkPermissions();
      if (st.display !== 'granted') st = await P.LocalNotifications.requestPermissions();
      return st.display === 'granted';
    },
    /* replace every scheduled reminder with this list */
    async schedule(list) {
      if (!native || !P.LocalNotifications) return;
      const pend = await P.LocalNotifications.getPending();
      if (pend.notifications.length) await P.LocalNotifications.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
      if (list.length) await P.LocalNotifications.schedule({ notifications: list });
    },
    onNotificationTap(fn) { if (P.LocalNotifications) P.LocalNotifications.addListener('localNotificationActionPerformed', e => fn(e.notification && e.notification.extra)); }
  };
})();

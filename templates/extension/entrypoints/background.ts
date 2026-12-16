export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(({ reason }) => {
    console.log(`[${browser.runtime.getManifest().name}] installed (${reason})`);
  });
});

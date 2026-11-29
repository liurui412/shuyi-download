const manifestUrl = new URL("latest.json", document.baseURI);
const owner = "liurui412";
const repository = "shuyi-download";

function isTrustedApkUrl(value) {
  try {
    const url = new URL(value);
    const parts = url.pathname.split("/").filter(Boolean);
    return url.protocol === "https:" && url.hostname === "github.com" &&
      !url.username && !url.password && !url.search && !url.hash &&
      parts.length === 6 && parts[0] === owner && parts[1] === repository &&
      parts[2] === "releases" && parts[3] === "download" &&
      parts[5].toLowerCase().endsWith(".apk");
  } catch (_) { return false; }
}

function validManifest(value) {
  return value && value.schemaVersion === 1 && value.published === true &&
    typeof value.versionName === "string" && value.versionName.trim().length > 0 &&
    Number.isSafeInteger(value.versionCode) && value.versionCode > 0 &&
    Array.isArray(value.releaseNotes) && value.releaseNotes.length <= 10 &&
    value.releaseNotes.every((note) => typeof note === "string" && note.length <= 300) &&
    typeof value.sha256 === "string" && /^[a-fA-F0-9]{64}$/.test(value.sha256) &&
    typeof value.mandatory === "boolean" && isTrustedApkUrl(value.apkUrl);
}

async function loadRelease() {
  const state = document.querySelector("#release-state");
  const version = document.querySelector("#version-line");
  const notes = document.querySelector("#release-notes");
  const download = document.querySelector("#download-button");
  const error = document.querySelector("#release-error");
  try {
    const response = await fetch(manifestUrl, { cache: "no-store", headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error("manifest unavailable");
    const value = await response.json();
    if (!value || value.schemaVersion !== 1) throw new Error("unsupported manifest");
    if (value.published !== true) {
      state.textContent = "暂未发布 APK";
      version.textContent = "正式版本发布后会在这里显示下载信息。";
      return;
    }
    if (!validManifest(value)) throw new Error("invalid manifest");
    state.textContent = "Android 最新版本";
    version.textContent = `${value.versionName} · 版本号 ${value.versionCode}`;
    notes.replaceChildren(...value.releaseNotes.map((note) => {
      const item = document.createElement("li"); item.textContent = note; return item;
    }));
    notes.hidden = value.releaseNotes.length === 0;
    download.href = value.apkUrl;
    download.hidden = false;
  } catch (_) {
    state.textContent = "版本信息暂不可用";
    version.textContent = "";
    error.hidden = false;
  }
}

loadRelease();

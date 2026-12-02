// Page content. HTML strings; `code(lang, text)` renders a copyable block.
import { IOS, ANDROID, KEYS } from './data.mjs'

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const code = (label, text) => `<figure class="code"><figcaption>${label}<button type="button" class="copy">Copy</button></figcaption><pre><code>${esc(text.trim())}</code></pre></figure>`
export const STATES = {
  granted: ['Allowed.', 'Use the feature.'],
  limited: ['Partially allowed, such as selected photos or contacts.', 'Use the feature with what you were given.'],
  denied: ['Not granted. You can still call <code>request</code>.', 'Call <code>request</code> when the user asks for the feature.'],
  blocked: ['The OS will not prompt again. Only Settings can change it.', 'Explain why, then offer a button that calls <code>openSettings()</code>.'],
  unavailable: ['Not supported on this device or OS version, not compiled in, or restricted.', 'Hide the feature or offer another path.'],
}
const chip = (s) => `<span class="chip ${s}"><i></i>${s}</span>`
const table = (head, rows) => `<div class="scroll"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
const c = (s) => `<code>${s}</code>`

export default [
  { slug: 'index', group: 'Begin', nav: 'Overview', title: 'Permissions for NitroUI',
    lead: 'Check and request native iOS and Android permissions with the API of react-native-permissions. No React Native or Expo runtime.',
    body: `
<p class="actions"><a class="button" href="start.html">Get started</a><a class="button ghost" href="api.html">Read the API</a></p>
${code('Terminal', 'bun add nitro-ui-permissions\nbun run nitro-ui prepare')}
<h2>See it run</h2>
<div class="phones">
<figure><img src="demo-ios.gif" width="360" height="783" alt="Example app requesting permissions on an iOS simulator"><figcaption>iOS simulator</figcaption></figure>
<figure><img src="demo-android.gif" width="360" height="800" alt="Example app requesting permissions on an Android emulator"><figcaption>Android 17 emulator</figcaption></figure>
</div>
<h2>Five answers, the same on both platforms</h2>
<p>Every check and request resolves to one of these. <a href="statuses.html">See how they change</a>.</p>
<dl class="states">${Object.entries(STATES).map(([s, [m]]) => `<div><dt>${chip(s)}</dt><dd>${m}</dd></div>`).join('')}</dl>
<h2>What you get</h2>
<ul>
<li>${c('check')} never prompts, and importing the package never prompts.</li>
<li>Requests are serialized, so system dialogs do not overlap.</li>
<li>iOS handlers are opt-in, so you only link the APIs you use.</li>
<li>Android requests survive Activity recreation (rotation, font size changes).</li>
<li>A missing iOS usage description rejects the promise instead of crashing the app.</li>
</ul>
<p class="note">This is an early release (0.2.0) for NitroUI 0.2.x, which is built on an alpha of Nitro. <a href="platforms.html#tested">See what has been tested</a>.</p>` },

  { slug: 'start', group: 'Begin', nav: 'Getting started', title: 'Getting started',
    lead: 'From an empty NitroUI app to a working camera prompt.',
    body: `
<h2>Requirements</h2><p>NitroUI 0.2.x, iOS 16 or later, Android 8.0 (API 26) or later.</p>
<h2>1. Install</h2>${code('Terminal', 'bun add nitro-ui-permissions\nbun run nitro-ui prepare')}
<h2>2. Declare what you use</h2>
<p>The library never edits your app’s configuration. Add only what you request.</p>
${code('ios Info.plist', '<key>NSCameraUsageDescription</key>\n<string>Take photos for your profile.</string>')}
${code('android/app/src/main/AndroidManifest.xml', '<uses-permission android:name="android.permission.CAMERA" />')}
<p>Camera, microphone, photo library and when-in-use location are compiled on iOS by default. For anything else, use the <a href="configure.html">configuration builder</a>.</p>
<h2>3. Ask at the moment you need it</h2>
${code('TypeScript', `import { Platform } from 'nitro-ui-core'
import { check, request, openSettings, PERMISSIONS, RESULTS } from 'nitro-ui-permissions'

const camera = Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA

async function ensureCamera() {
  if ((await check(camera)) === RESULTS.GRANTED) return true

  const status = await request(camera)
  if (status === RESULTS.BLOCKED) {
    // Explain why in your own UI, then offer a button that calls openSettings().
  }
  return status === RESULTS.GRANTED
}`)}
<h2>4. Rebuild the native app</h2><p>Native configuration only takes effect in a new build. On a fresh install ${c('check')} returns ${chip('denied')} and ${c('request')} shows the system dialog.</p>
<h2>Try the example app</h2>${code('Terminal', 'git clone https://github.com/trentiums/nitro-ui-permissions\ncd nitro-ui-permissions && bun install\ncd example && bun run ios      # or: bun run android')}` },

  { slug: 'configure', group: 'Begin', nav: 'Configuration', title: 'Configuration builder',
    lead: 'Tick what your app uses and copy the exact files you need.',
    body: `
<h2>iOS permissions</h2>
<p>Apple can reject an app that links a permission API without the matching usage string, so handlers are opt-in.</p>
<fieldset class="picks" id="ios-picks"><legend>iOS</legend>${IOS.map((p) => `<label><input type="checkbox" value="${p.name}" data-keys="${p.keys.join(' ')}"${p.isDefault ? ' checked' : ''}>${p.name}</label>`).join('')}</fieldset>
<div id="ios-warn" class="note warn" hidden></div>
${code('ios/nitro-ui-permissions.json', ' ').replace('<code>', '<code id="out-json">')}
${code('Info.plist', ' ').replace('<code>', '<code id="out-plist">')}
<p>Then apply it from the app folder:</p>${code('Terminal', 'bun run nitro-ui-permissions\nbun run nitro-ui prepare')}
<p>Run these again whenever you change the list or reinstall dependencies; adding the first command to your ${c('postinstall')} script before ${c('nitro-ui prepare')} does that. A permission that is not compiled reports ${chip('unavailable')}. Notifications are always available.</p>
<p class="note">Only add ${c('Siri')} if your app has the Siri entitlement. Without it iOS terminates the app as soon as the status is checked.</p>
<h2>Android permissions</h2>
<fieldset class="picks" id="android-picks"><legend>Android</legend>${ANDROID.map((p) => `<label><input type="checkbox" value="${p.id}"${['CAMERA'].includes(p.name) ? ' checked' : ''}>${p.name}</label>`).join('')}</fieldset>
${code('AndroidManifest.xml', ' ').replace('<code>', '<code id="out-manifest">')}
<p>An undeclared permission is denied by Android without a prompt.</p>` },

  { slug: 'statuses', group: 'Understand', nav: 'Statuses', title: 'Statuses and how they change',
    lead: 'Pick a status to see what it means and what your app should do next.',
    body: `
<h2>Explorer</h2>
<div class="explorer"><div role="tablist" aria-label="Status">${Object.keys(STATES).map((s, i) => `<button type="button" role="tab" id="tab-${s}" aria-controls="panel-${s}" aria-selected="${i === 2}" class="chip ${s}"><i></i>${s}</button>`).join('')}</div>
${Object.entries(STATES).map(([s, [m, d]], i) => `<div role="tabpanel" id="panel-${s}" aria-labelledby="tab-${s}"${i === 2 ? '' : ' hidden'}><p><strong>Means</strong> ${m}</p><p><strong>Do</strong> ${d}</p></div>`).join('')}</div>
<h2>Transitions</h2>
${table(['From', 'Event', 'To'], [
  [chip('denied'), 'User allows the prompt', chip('granted')],
  [chip('denied'), 'User picks only some photos or contacts', chip('limited')],
  [chip('denied'), 'iOS: user refuses', chip('blocked')],
  [chip('denied'), 'Android: user refuses a second time', chip('blocked')],
  [chip('blocked'), 'User changes it in Settings', 'whatever they chose'],
])}
<p class="note">On Android, ${c('check')} cannot tell “never asked” from “permanently denied”: both are ${chip('denied')}. Only ${c('request')} reports ${chip('blocked')}.</p>
<h2>Handle all five</h2>
${code('TypeScript', `switch (await request(permission)) {
  case RESULTS.GRANTED:
  case RESULTS.LIMITED:     return start()
  case RESULTS.DENIED:      return showAskAgain()
  case RESULTS.BLOCKED:     return showOpenSettings()
  case RESULTS.UNAVAILABLE: return hideFeature()
}`)}` },

  { slug: 'permissions', group: 'Reference', nav: 'Permissions', title: 'Permission catalogue',
    lead: `${IOS.length - 1} iOS handlers, notifications, and ${ANDROID.length} Android constants.`,
    body: `
<p><label class="filter">Filter <input type="search" id="filter" placeholder="camera, calendar, bluetooth"></label></p>
<h2>iOS</h2>
${table(['Name in config', 'PERMISSIONS.IOS', 'Info.plist key'], IOS.map((p) => [c(p.name) + (p.isDefault ? ' <small>default</small>' : ''), p.constant ? c(p.constant) : 'location accuracy functions', p.keys.map(c).join('<br>')]))}
<h2>Android</h2>
<p>Every constant goes through one runtime-permission path. Declare it in your manifest and follow Android’s rules; for example, request foreground location before ${c('ACCESS_BACKGROUND_LOCATION')}.</p>
${table(['PERMISSIONS.ANDROID', 'Manifest name'], ANDROID.map((p) => [c(p.name), c(p.id)]))}` },

  { slug: 'api', group: 'Reference', nav: 'API', title: 'API reference',
    lead: 'All functions return promises. Import them by name from nitro-ui-permissions.',
    body: [
      ['check', 'check(permission): Promise<PermissionStatus>', 'Reads the current status. Never prompts.', `const status = await check(PERMISSIONS.IOS.CAMERA)`],
      ['request', 'request(permission, rationale?): Promise<PermissionStatus>', 'Prompts only if the OS can still show a dialog. <code>rationale</code> is <code>() => Promise&lt;boolean&gt;</code>, called on Android when the OS recommends explaining first; resolve <code>false</code> to only check.', `const status = await request(PERMISSIONS.ANDROID.CAMERA, () => showExplanation())`],
      ['checkMultiple', 'checkMultiple(permissions): Promise<Record<Permission, PermissionStatus>>', 'Checks several without prompting.', `const all = await checkMultiple([PERMISSIONS.IOS.CAMERA, PERMISSIONS.IOS.MICROPHONE])`],
      ['requestMultiple', 'requestMultiple(permissions): Promise<Record<Permission, PermissionStatus>>', 'Requests several; duplicates are removed.', `const results = await requestMultiple([PERMISSIONS.IOS.CAMERA, PERMISSIONS.IOS.MICROPHONE])`],
      ['checkNotifications', 'checkNotifications(): Promise<{ status, settings }>', '<code>settings</code> is <code>{}</code> on Android.', `const { status, settings } = await checkNotifications()`],
      ['requestNotifications', 'requestNotifications(options?, rationale?): Promise<{ status, settings }>', 'Prompts on iOS and Android 13+. Options: <code>alert</code>, <code>badge</code>, <code>sound</code>, <code>carPlay</code>, <code>criticalAlert</code>, <code>provisional</code>, <code>providesAppSettings</code>.', `await requestNotifications(['alert', 'badge', 'sound'])`],
      ['openSettings', "openSettings(type?): Promise<void>", "<code>'application'</code> (default) or <code>'notifications'</code>; Android also <code>'alarms'</code> and <code>'fullscreen'</code>.", `await openSettings('notifications')`],
      ['location-accuracy', "checkLocationAccuracy() / requestLocationAccuracy({ purposeKey }): Promise<'full' | 'reduced'>", 'iOS only. Needs <code>LocationAccuracy</code> in the config and location access already granted.', `const accuracy = await requestLocationAccuracy({ purposeKey: 'navigation' })`],
      ['openPhotoPicker', 'openPhotoPicker(): Promise<void>', 'iOS only. Lets the user change a limited photo selection. Rejects <code>cannot_open_limited_picker</code> unless access is <code>limited</code>.', `if ((await check(PERMISSIONS.IOS.PHOTO_LIBRARY)) === RESULTS.LIMITED) await openPhotoPicker()`],
      ['openContactPicker', 'openContactPicker(): Promise<void>', 'iOS 18+. The same for limited contact access.', `if ((await check(PERMISSIONS.IOS.CONTACTS)) === RESULTS.LIMITED) await openContactPicker()`],
      ['android-checks', 'canScheduleExactAlarms() / canUseFullScreenIntent(): Promise<boolean>', 'Android only.', `if (!(await canScheduleExactAlarms())) await openSettings('alarms')`],
    ].map(([id, sig, text, ex]) => `<h2 id="${id}">${id === 'location-accuracy' ? 'Location accuracy' : id === 'android-checks' ? 'Android capability checks' : id}</h2><p class="sig"><code>${esc(sig)}</code></p><p>${text}</p>${code('TypeScript', ex)}`).join('') +
    `<h2>Errors</h2>${table(['Code', 'Cause'], [[c('E_MISSING_USAGE_DESCRIPTION'), 'Add the Info.plist key.'], [c('E_INVALID_ACTIVITY'), 'No Android Activity is attached.'], [c('cannot_open_limited_picker'), 'Access is not limited.'], [c('cannot_check_location_accuracy'), 'Location access has not been granted.']])}` },

  { slug: 'recipes', group: 'Build', nav: 'Recipes', title: 'Recipes', lead: 'Patterns for the situations every app meets.',
    body: `
<h2>Check on start, request on tap</h2><p>Read the status when the screen appears. Prompt only after the user asks for the feature.</p>
${code('TypeScript', `const status = await check(camera)            // on screen start: never prompts
const onScanPressed = () => request(camera)    // on user action`)}
<h2>Recover from blocked</h2><p>On Android, dismissing a first prompt also returns ${c('blocked')}, so offer a retry as well as Settings.</p>
${code('TypeScript', `const retry = () => request(camera)
const settings = () => openSettings()`)}
<h2>Refresh after Settings</h2><p>The library has no app-resume event. Re-run ${c('check')} when the user refreshes or returns to the screen.</p>
<h2>Camera and microphone together</h2>
${code('TypeScript', `const wanted = Platform.OS === 'ios'
  ? [PERMISSIONS.IOS.CAMERA, PERMISSIONS.IOS.MICROPHONE]
  : [PERMISSIONS.ANDROID.CAMERA, PERMISSIONS.ANDROID.RECORD_AUDIO]

const results = await requestMultiple(wanted)
const ready = wanted.every((p) => results[p] === RESULTS.GRANTED)`)}
<h2>Photos with partial access</h2><p>Treat ${chip('granted')} and ${chip('limited')} as usable. On Android 14, declare ${c('READ_MEDIA_VISUAL_USER_SELECTED')}.</p>
<h2>Background location</h2><p>Ask for foreground location first, explain why you need it all the time, then ask for ${c('ACCESS_BACKGROUND_LOCATION')} (Android) or ${c('LOCATION_ALWAYS')} (iOS).</p>` },

  { slug: 'platforms', group: 'Understand', nav: 'Platform notes', title: 'Platform notes', lead: 'Where iOS and Android behave differently, and what has been run.',
    body: `
<h2>Android</h2><ul>
<li>${c('check')} cannot tell “never asked” from “permanently denied”.</li>
<li>Dismissing a first-time prompt returns ${c('blocked')}, although a later ${c('request')} shows the dialog again. react-native-permissions behaves likewise.</li>
<li>Below Android 13 there is no photo permission under the media names (${c('unavailable')}) and no notification prompt.</li></ul>
<h2>iOS</h2><ul>
<li>Only compiled handlers answer; the rest report ${c('unavailable')}.</li>
<li>Checking ${c('Siri')} without the entitlement terminates the app.</li>
<li>The limited photo and contact pickers need limited access.</li></ul>
<h2 id="tested">What has been tested</h2>
${table(['Area', 'iOS', 'Android'], [
  ['Core check, request, notifications, settings', 'Run', 'Run'],
  ['Camera, microphone, photos, foreground location', 'Run', 'Run'],
  ['Calendars, contacts, location always, media, reminders, speech, tracking', 'Run', 'n/a'],
  ['Bluetooth, Face ID, motion, StoreKit', 'Run on an iPhone', 'n/a'],
  ['Siri', 'Build tested', 'n/a'],
  ['Background location, contacts, calendar, Bluetooth, activity, phone, SMS, sensors, Wi-Fi', 'n/a', 'Run (API 37)'],
  ['Other Android constants', 'n/a', 'Build tested'],
  ['Limited photo picker', 'Only the not-limited rejection', 'n/a'],
])}
<p>Runs cover an iOS simulator, an iPhone and Android 13, 14 and 17 emulators. The <a href="https://github.com/trentiums/nitro-ui-permissions/blob/main/TEST_REPORT.md">test report</a> lists each scenario.</p>` },

  { slug: 'migrate', group: 'Build', nav: 'Migrating', title: 'Migrating from react-native-permissions', lead: 'The calls keep their signatures. Three things change.',
    body: `
<h2>1. The import</h2>${code('Before', "import { request, PERMISSIONS } from 'react-native-permissions'")}${code('After', "import { request, PERMISSIONS } from 'nitro-ui-permissions'")}
<h2>2. Rationales are functions</h2><p>NitroUI has no built-in Alert, so render your own UI.</p>
${code('Before', "request(permission, { title: 'Camera', message: 'To scan codes', buttonPositive: 'OK' })")}${code('After', 'request(permission, () => showMyDialog()) // resolves true or false')}
<h2>3. iOS setup</h2><p>Move your ${c('setup_permissions')} Podfile list into ${c('ios/nitro-ui-permissions.json')} with the <a href="configure.html">configuration builder</a>, and remove Expo config plugins.</p>
<h2>Not supported</h2><p>Windows, React Native and Expo apps, and object-form rationales.</p>` },

  { slug: 'agents', group: 'Build', nav: 'AI agents', title: 'For AI coding agents', lead: 'A skill ships in the package that teaches an agent to install, configure and call the library.',
    body: `
<h2>Add the skill to your app</h2>${code('Terminal', 'mkdir -p .agents/skills\ncp -R node_modules/nitro-ui-permissions/skills/nitro-ui-permissions .agents/skills/')}
<p>Use ${c('.claude/skills/')} instead for Claude Code.</p>
<h2>What it covers</h2><ul><li>Native configuration for both platforms.</li><li>The API and the status rules.</li><li>Android’s denial caveats and how to verify the result.</li></ul>
<p><a href="https://github.com/trentiums/nitro-ui-permissions/blob/main/skills/nitro-ui-permissions/SKILL.md">Read the skill on GitHub</a>.</p>` },
]

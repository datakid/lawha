# Lawha — the everyday printing press

An Arabic-first, print-first announcement studio. Write useful words, choose a considered composition, review a physical-page proof, then print. Plain HTML, CSS, and JavaScript; no framework, build step, backend, or code comments.

This project preserves the supplied studio rather than replacing it. https://github.com/datakid/el-messiry is the upstream reference; this project does not modify that remote repository.

## Open the project

- `index.html`: the studio, starting in Words.
- `identity.html`: the Press Rosette identity presentation and original image downloads.
- Open through the project preview or any static HTTP server, not a `file:` URL.
- No production deployment has been requested or performed. There is no new public production URL. Saving project files updates the editable project, not an independently deployed website.

## Release polish — 2026-11-11

### Appearance

- System, Light, and Dark are available from the appearance button in both page headers.
- System is the default and follows operating-system changes while the page is open.
- An explicit choice persists across reloads and is shared between open same-origin tabs and the identity page.
- The small head script applies the preference before styles render, avoiding a light-theme first paint when Dark is saved.
- The interface theme never changes the design palette, print colors, QR colors, or saved announcement content. The physical-paper preview remains light.
- Both themes cover navigation, editors, custom dropdowns, print desk, menus, dialogs, tooltips, and save feedback.

### Layout and quality of life

- Refined spacing, typography, form heights, panel rhythm, canvas framing, and contrast.
- Desktop panels and workspace scroll independently; the complete fitted sheet remains visible at the checked desktop size.
- Sticky phone header and workflow navigation, better touch targets, explicit print-desk close control, an editor shortcut, and a contextual Back to proof button.
- Persistent workflow save feedback; an untouched starter correctly says that edits will save here, rather than claiming an unsaved starter has been saved.
- Accurate template-result count, clear-search control, empty state, and a Community category.
- Loaded saved designs receive a replacement confirmation before applying another starter or importing. Cancellation preserves the stored design; replacements remain undoable.
- Invalid, unsaved schedule times prevent the print proof from opening and receive focus with an explanation.
- Skip link, named dialogs, named icon actions, exposed expanded/pressed states, keyboard appearance navigation, Escape/focus restoration, inline-editor labels, and reduced-motion support.
- All original supplied images are used as JPEGs. Broken SVG references and misleading SVG download labels were removed; no substitute artwork was generated.

## Retained studio features

- Purpose → Words → Typesetting → Paper workflow.
- Seven Arabic/English starting briefs: tutor, clinic, fitness, shop/café, event, course, and prayer timetable.
- Editorial, Noticeboard, and Schedule-led compositions.
- Direct paper editing and detailed form editing; schedule groups/slots, fully-booked states, contact details, and a contact QR.
- Six announcement palettes, three Arabic typefaces, stacked/two-column schedules, decorative-detail controls, number styles, and 12/24-hour time formats.
- A4, A5, and Letter; portrait/landscape; ink-friendly black-and-white output.
- Optional nonprinting safe-area guides, fit/custom zoom, clean preview, undo/redo, automatic local saves, JSON backup/import, help, and keyboard shortcuts.
- Styled dropdowns with keyboard navigation, styled confirmations, and a print proof before the browser print bridge.
- Content fit, approximate small-text size, safe-area, QR, and sample-contact/prayer-time warnings. Content overflow blocks final printing.
- No Lawha branding printed on the announcement.

## Files

| Path | Responsibility |
| --- | --- |
| `css/style.css` | Supplied base studio styles |
| `css/press.css` | Supplied print-first studio and print styles |
| `css/polish.css` | Interface tokens, light/dark themes, release layout, responsive and accessibility polish |
| `js/theme.js` | Early appearance application, persistence, OS updates, and appearance UI |
| `js/app.js` | Existing v2 model, persistence, history, editing, import/export, and page rendering |
| `js/press.js` | Custom selects, compositions, guides, confirmations, and print proof |
| `js/polish.js` | Save/search feedback, mobile navigation, editor labels, and focus improvements |
| `css/identity.css`, `css/identity-polish.css` | Identity page and shared appearance styling |
| `images/lawha-icon.jpg` | Original uploaded icon, also the favicon |
| `images/lawha-rosette.jpg`, `images/lawha-ink.jpg` | Original uploaded identity marks |

## Storage and data safety

There are no accounts, platform tables, cloud saves, backend services, or visitor-binary uploads.

- `localStorage['lawha:v2']`: existing v2 announcement JSON. The key and format are unchanged. Groups, slots, contacts, supported legacy photo values, and unknown extra fields remain preserved by the existing normalization/import paths. Missing composition uses Editorial; no record reset or storage migration was performed.
- `localStorage['lawha:appearance']`: only `system`, `light`, or `dark`. This independent interface preference does not replace or modify the announcement record or the design's `theme` palette field.
- History remains in memory during the session. Ordinary announcement persistence occurs after edits; selecting an interface theme does not create an announcement record.
- Invalid/unreadable original announcement data is left untouched and blocks automatic overwrites. Backup guidance is shown. Failed writes are reported, and leaving with an edited, storage-blocked design prompts the browser's unsaved-work protection.
- Imports read a local JSON text file; they do not upload it. Export downloads a reusable JSON backup. No new photo-upload workflow or binary database storage was added.

Browser records belong to their browser profile and exact origin. A new preview or production origin cannot read records from the original URL. Export from the original browser/origin and import at the new one to move a design. Tests run in isolated browsers cannot inspect or recover an owner's real browser records.

## Print boundary

Prepare to print opens the styled proof first. Only explicit confirmation opens the operating system/browser print dialog. To save a PDF, choose Save as PDF there. Match paper size and orientation, use 100% scale and no margins, turn browser headers/footers off, and enable background graphics for color printing. Editor UI, menus, dialogs, and guides are excluded from print styles.

This is not an independent PDF renderer or professional prepress system. Fit and point-size checks are heuristics, not printer certification. There is no CMYK conversion, profile validation, bleed/crop-mark generation, physical QR scan verification, or viewing-distance guarantee. Print one physical sample before a batch. Prayer times and sample contact details must be replaced/verified locally. Changing content language changes direction/formatting, not existing words.

## Verification in this project

All listed suites passed in the provided Chromium browser tools. Tests must be opened in fresh, isolated browser contexts, never a browser/origin holding real designs. Editing suites refuse to proceed if an announcement already exists. The protected-storage suite intentionally seeds an invalid test record only when no record exists, and leaves it in place; it is not a repair or cleanup utility.

| Entry | Verified scope |
| --- | --- |
| `tests/browser-check.html` | 18 original workflow checks: templates, editing, schedules, history, palette/layout, geometry, persistence, mobile ordering/overflow, help, QR |
| `tests/press-check.html` | 22 print-desk checks: dropdowns, compositions, history, guides, proof, print bridge stub, time validation, import confirmation, prior-v2/extra-field preservation, overflow blocking |
| `tests/polish-check.html` | 25 desktop release checks, plus 2 phone print-desk checks; ends with dark print proof open |
| `tests/appearance-check.html` | Same release checks; ends with the actual dark appearance menu open |
| `tests/responsive-check.html` | 41 geometry checks across 320, 360, 390, 600, 760, 768, 820, 1024, 1100, 1280, 1440, and 1600 CSS pixels; ends at 320px |
| `tests/theme-system-check.html` | 7 OS-change/override/fallback checks using the actual theme script and a controlled media-query event fixture |
| `tests/storage-check.html` | 5 checks proving unreadable original bytes are not overwritten by load, editing, or theme changes |

The release suite checks every paper element's computed text/background colors before and after switching themes, verifies saved announcement bytes are unchanged by appearance changes, reload persistence, keyboard behavior, cross-tab preference updates, confirmations, search, invalid-time proof protection, accessible dialog names, logo loading, and page overflow.

Actual rendered screenshots were reviewed at desktop and phone sizes in light and dark themes, including appearance menus, print proofs, long forms, the 320px studio, and the identity page. No application console errors were observed in passing suites; the preview platform emits iframe sandbox warnings. Code files contain no comments.

Not verified: physical printer output, generated PDF page count, real QR camera scanning, Safari/Firefox, actual device/browser chrome, offline operation, or a complete accessibility audit. The print regression test stubs `window.print`; it does not prove a successful physical print.

## Dependencies and handoff

Google Fonts supplies DM Sans, Manrope, Noto Naskh Arabic, Readex Pro, and Amiri. `qrcode-generator` 1.4.4 loads from jsDelivr. Design records are not sent to these services. First-load fonts and QR availability depend on the network; fallback fonts and QR warnings are provided. There is no service worker or offline-install promise.

Original identity images are the supplied raster JPEGs, not scalable SVG source. Downloads are accurately labeled JPEG. A source-vector/ICO/apple-touch asset set can be supplied later if required.

Before a public release:

1. Run physical A4/A5/Letter and PDF output checks, including a dense schedule and a real QR scan.
2. Complete a Safari/Firefox and real-device smoke test.
3. Export any important design from its original origin before moving to a new URL.
4. Publish only after explicit owner authorization; no deployment or data migration was performed here.

Optional future work: full Arabic interface localization, a nondestructive multi-design library, verified pagination/paired-A5 output, and approved accessible photo management. These are not part of this polish pass.

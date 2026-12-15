# Lawha

Lawha is a browser-based text editor and file converter. Turn notes into a document, paste a table into a spreadsheet, build slides from an outline, or prepare a paginated PDF. Import an existing file to reuse its text or saved cell values in a new layout. Processing happens on the device, without a conversion server, account or API key.

**Choose Edit & reflow or Preserve pages in one workspace.** Keep the original when you need native objects, formulas, annotations or signatures.

## Visual conversion

Import a PPTX, HTML/HTM, PDF, DOCX, PNG, JPEG or WebP and choose **Preserve pages** in the review dialog. Select HTML, PPTX, PDF, DOCX or a ZIP of numbered PNGs. PPTX defaults to HTML; HTML defaults to PPTX. Each output page is a static image. The preview is the basis of the export, not a guarantee of identical rendering in Office. Slide and Word outputs fit pages into a common aspect ratio. PDF output supports mixed page sizes. Scanned PDFs and image-only slides do not require OCR for this workflow.

Use **Edit & reflow** when text extraction succeeds to work with editable content. Switching to Preserve pages uses the original file, not your edits. Switching back retains the edited text. The download menu also exports a standalone HTML document with selectable SVG text or a PNG ZIP from any ordinary preview. A simple HTML table imports as a spreadsheet. XLSX and OpenDocument imports remain extraction-only.

`pages.js` manages the fixed canvases in memory and `frame.html` loads local DOMPurify, html2canvas-pro, docx-preview and pptx-preview. HTML is static: use embedded images and styles, not scripts or remote assets. Use `.slide`, `.page`, `[data-page]` or a sequence of sections to delimit pages. Unmarked HTML is captured as one surface in a 1280 × 720 viewport. Check fonts, charts, unsupported CSS, animations, hidden layers and Word pagination before export. For demanding Office layouts, export a PDF in the original application first. Fixed conversion accepts at most 120 pages and 56 million rendered pixels combined. High-resolution images may be reduced.

`/tests/pages-check.html` contains browser fixtures for HTML boundaries, slide rendering, page colors, round trips and package checks. Use a fresh profile. Verify representative real files in the target Office applications separately.

## Workflow

1. Type or paste text, choose **Import file**, or drop one file onto the workspace. The Paste button replaces the editor; keyboard paste works at the selection.
2. For imports, review the extraction report and excerpt. Cancel to leave the editor unchanged, or accept the extracted content. **Back to draft** restores the previous draft.
3. Choose Document, Spreadsheet, Slides or PDF. Edit the source, select a theme, inspect thumbnails and expand the preview to check small details.
4. Use **Page setup** for a print proof, margins, orientation, paper size, page numbering and output-specific options. A range such as `1-3, 5` applies to PDF and print only.
5. Download the primary format or open the adjacent menu for alternatives, including the editor source as UTF-8 Markdown. Save imported edits before leaving the page.

### Source conventions

- Documents and PDF: `#` and `##` mark headings. Use `- ` for bullets, `**text**` for bold and `---` on a line by itself for a page break. The first line of a section normally becomes a title. Empty sections are ignored.
- Slides: separate sections with `---`. The first line is the slide title. Enable heading-based splitting in Page setup if needed. Long sections can continue onto additional slides.
- Tables: paste an HTML table or use tabs, commas, pipes, semicolons or aligned spaces. Quoted delimited fields can contain line breaks and doubled quotes. Simple Markdown and MediaWiki tables are recognized. Check automatic detection and change the delimiter if the columns look wrong.
- Shortcuts: Ctrl/⌘+B toggles bold; Ctrl/⌘+Enter inserts a break outside spreadsheet mode. Left and right arrows navigate pages outside the editor. The direction control cycles between automatic, left-to-right and right-to-left.

## Edit & reflow formats and fidelity

| Input | What is imported |
| --- | --- |
| TXT, MD, CSV, TSV | UTF-8 or BOM-marked UTF-16 text. Line endings are normalized. Markdown support is limited to the editor conventions above. |
| DOCX, ODT | Paragraph text and some structural markers. DOCX recognizes common heading styles, direct bold runs, explicit page breaks and basic table rows. Headers and footers can be flattened into the body. Complex styling, nested tables and list numbering may change. |
| PPTX, ODP | Slide text in file order, not visual reading order. Image-only slides can be omitted. ODP descriptions can supply text when paragraphs are absent. No animation, embedded media or master layout transfer. |
| XLSX, ODS | Saved display values. Sheets marked hidden by the parser and empty sheets are skipped. Multiple included sheets are stacked with their names as rows. Formulas are not recalculated; uncached values may be blank. Merged regions, charts and workbook structure are not reconstructed. |
| PDF | Extractable text grouped by page. See below. |

| Output | Behavior |
| --- | --- |
| DOCX, ODT | Editable, reflowable paragraphs. Fonts and pagination depend on the receiving application. |
| XLSX, ODS | One worksheet. Simple short decimal numbers may be numeric; leading-zero identifiers and long digit strings are kept as text. No executable formulas are generated from the editor. |
| PPTX, ODP | PPTX uses editable text over rendered backgrounds. ODP uses slide images with text descriptions, not editable text boxes. |
| PDF, Print | Direct PDF uses standard PDF fonts for supported lines and rasterizes other lines, which then cannot be searched or copied. Browser Print uses SVG text and can be a better option for complex scripts. Font metrics, margins and printer settings can change results. |
| MD | Current source, including formatting markers, not the rendered layout or the original uploaded file. |

### PDF text extraction compatibility

- **Searchable PDFs:** Lawha reads the existing text layer. It reconstructs line and word spacing from text positions, not a semantic document model. Review columns, tables, ligatures, rotated text, RTL order and unusual fonts.
- **Scans and image-only documents:** no built-in optical character recognition (OCR). A file with no extractable text is not imported. Blank pages and lettering drawn as paths can also yield no text. Use OCR to create a searchable PDF first.
- **Mixed PDFs:** the report identifies pages with no text and pages that failed to read. Accepting a partial import keeps only pages that yielded text. Page numbers in the new output may differ. Pages with fewer than 35 non-whitespace characters or possible mapping errors are flagged for review. These checks cannot guarantee completeness: a scan with a text footer or a faulty OCR layer may still return text.
- **Protected or damaged PDFs:** password prompts are not supported. Use an unlocked copy you have permission to process. Repair or re-export unreadable files before retrying.

## Privacy and storage

The app runs from static files. It does not upload source documents or extracted content. The current ordinary draft (text, output mode and theme) is saved under `lawha.text.v1` in localStorage for the current browser profile and origin. This is not encrypted storage, version history or cloud backup. Browser restrictions, clearing site data or switching domains can make a draft unavailable. Imported content and edits stay in memory; print settings are session-only. Clipboard access depends on browser permissions.

## Processing limits

| Resource | Limit |
| --- | --- |
| Input | 50 MiB per file; plain text inputs also limited to 2,000,000 bytes |
| Office archives | 5,000 entries, 80 MB declared expanded size; 16 MB per XML component read by the document parser |
| Editor | 500,000 UTF-16 code units, 15,000 lines, 500 document or slide sections |
| PDF | 500 input pages; 500 pages per direct export, with a 100-million-pixel budget for rasterized text lines |
| Workbook import | 100,000 cells across used ranges, up to 256 columns per included sheet |
| Spreadsheet preview | 512 columns, 150,000 cells in the bounding rectangle |
| Presentation export | 120 slides, or 30 for ODP |

Limits are safeguards, not throughput guarantees. Browser memory, particularly on phones, can impose smaller practical limits. Split large sources and use page ranges for PDF export. Workers handle Office and text extraction, PDF parsing and document/spreadsheet packaging. Preview layout, drawing, slide packaging, final output checks and parts of PDF generation still use the main thread. Direct PDF generation yields periodically for progress and cancellation.

## Running Lawha

Serve the project root over HTTPS or localhost and open `/index.html`. Use a current browser with Web Workers, ES modules, Canvas and `Promise.withResolvers` for PDF.js. Serve `.js` and `.mjs` with a JavaScript MIME type and `.woff2` as `font/woff2`. Opening the HTML directly via `file:` is not supported. No build or package installation is required.

Runtime assets are local: `mark.svg`, inline icons, canvas illustrations, Inter, Arimo, Tinos, JSZip, SheetJS, PptxGenJS, jsPDF, PDF.js and the XML parser. Font subsets do not cover every script; missing glyphs use available device fonts. Editable Office formats reference fonts on the recipient's system rather than embedding the browser fonts. Library and font notices are in `lib/` and vendor distributions.

`sw.js` caches the app shell and runtime dependencies for repeat offline visits after successful installation. It uses network-first requests with a cached fallback, not a document store. Update the asset list and cache version when changing runtime files. No production URL is configured in the project.

## Architecture and verification

- `app.js`, `editor.js`, `ui.js`, `layout.js`: editor state, formatting, pagination, table parsing and preview.
- `office.js`, `convert.js`, `lib/pdf.worker.min.mjs`: review workflow, extraction and PDF processing.
- `export.js`, `package.js`, `print.js`: file generation, worker packaging, proof and printing. Office downloads are reopened to check required XML parts. Direct PDFs are checked for signature, end marker and expected page count. These checks do not validate visual fidelity or full file-format compliance.
- `/tests/browser-check.html`: run in a fresh browser profile on the same static server. The suite exercises the actual workspace with generated fixtures, checks widths from 320 to 1280 px, round-trips seven formats, tests PDF import failures and cancellation, previews 11,001 CSV rows and checks draft restoration.

Native Word, Excel, PowerPoint and LibreOffice fidelity, physical mobile devices, large real-world PDF collections and offline reloads require separate compatibility testing. Generated fixtures are not a substitute for checking the finished document in its target application.

Source project: [datakid/lawha](https://github.com/datakid/lawha).

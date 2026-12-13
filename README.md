# Lawha — text to files

Open `index.html` from the full folder or a static server. No build, account or document upload. Clipboard buttons require permission; keyboard paste works separately. HTTPS/localhost can cache the app after first visit. Keep `lib/` for offline use. No production deployment or public URL.

One edited draft (text, mode and theme) stays in localStorage under `lawha.text.v1`, not synced. Page options are per mode for this session only. Untouched examples switch with mode; edited text follows you. Paste button replaces editor content. Clear and loading examples change the saved draft.

## Office to PDF

Choose Office to PDF on `/index.html` or drop one .docx, .pptx or .xlsx file anywhere. `office.js` processes it in memory, without changing the saved editor draft. Check the extracted text, then download. For characters outside the direct PDF font range, use Print → Save as PDF with browser fonts. Neither route intentionally rasterizes Office text. ATS behavior depends on the receiving software. No data is posted or persisted by the converter.

The converter reflows Word paragraphs and explicit breaks, slide text in shape order and visible worksheets with formatted cached values. It does not reproduce Office layouts, calculate formulas, run OCR or include images or charts. Check contact information, reading order, symbols and dates. Encrypted files are unsupported. Limit: 20 MiB input; expanded content, worksheet ranges and preview size are also bounded. Local libraries added: SheetJS CE 0.20.3 and jsPDF-AutoTable 5.0.2.

## Quick editing

`editor.js` adds inline **bold** (Ctrl/Cmd+B), heading and list toggles, and session-only Auto/LTR/RTL direction. The source stays plain text with visible markers. Select lines to format several at once. Page/slide breaks are in the toolbar. `workspace.css` styles these controls. Test Office input with representative résumés, tables and multilingual samples; verify selection and copy order in a PDF reader before relying on extraction.

## Workflow

- Document: `#` and `##` headings, `-` bullets, editable DOCX and ODT. Use Page break or Ctrl/Cmd+Enter. Standalone `---` or `***` (three or more) work in Document, Slides and PDF. Empty sections are ignored. DOCX includes page geometry and explicit page breaks; natural wrapping and pagination depend on Office.
- Spreadsheet: paste delimited text or a web table. Auto detection can be overridden in Page setup. Quoted multiline values, uneven records and ordinary Markdown tables are supported. Empty lines are skipped. Rich paste uses the largest HTML table and expands spans with blank cells. Simple MediaWiki input uses the largest recognized table. Check inferred columns. XLSX/ODS keep ordinary numbers numeric, leading-zero IDs as text. XLSX carries paper, margins, print scaling and optional repeating/frozen first row. PDF can fit all columns, shrink the entire sheet onto one page or divide wide tables into panels. Very small print is flagged. Oversized rows can continue on another page.
- Slides: first line titles each slide. Use Slide break, Ctrl/Cmd+Enter or enable heading splitting in Page setup. Overflow creates continuation slides. PPTX uses editable text boxes over rendered artwork; ODP is image-based. Presentation files remain widescreen regardless of print settings.
- PDF / Print: direct text layout with Editorial, Compact or Simple preset. To preserve a spreadsheet or deck layout, use Page setup or the PDF menu in that mode. Choose paper, orientation, margins, numbering and pages (e.g. `1-3, 5`). Changes apply immediately; Reset restores mode defaults. Print invokes the system dialog using rendered pages. Direct PDF uses standard fonts for supported Latin text and images for other lines; metrics can differ slightly from canvas preview. Page selection and numbering apply to PDF/printing, not Office formats.

`app.js` handles source and slides; `layout.js` handles pages and tables; `ui.js` manages preview and editing; `print.js` handles setup, PDF and printing; `export.js` builds Office/OpenDocument files. Local libraries: Inter, JSZip 3.10.1, jsPDF 3.0.4, PptxGenJS 3.12.0. Bump `sw.js` cache version after changes.

## Release checks remaining

Compare exported samples in Word, Excel, PowerPoint and LibreOffice. Check repeated separators and headings, quoted multiline CSV, ragged tables, overlong cells, 100+ row sheets in all scaling modes, Arabic and mixed-direction content, page ranges and device print margins. Test offline reload and browser memory limits for large print jobs. No guarantee of lossless conversion of multiple tables, rich formatting or complex scripts.

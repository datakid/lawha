# Lawha — text to files

Based on the beta branch of https://github.com/datakid/lawha. Serve `/index.html` on HTTPS or localhost with JavaScript MIME types for .mjs. No build, account or backend. No public deployment URL. Local assets and a network-first service worker support repeat offline use. Bump the cache version in sw.js after changes.

## One workspace

Paste or type, or import one file with Import file or drag and drop. Review the source, choose Document, Spreadsheet, Slides or PDF, then download. The dropdown provides OpenDocument alternatives and PDF with the current layout. Standalone PDF uses document flow. Page setup includes print proof, paper size, margins, orientation and page ranges for PDF/printing. Use Ctrl/Cmd+B for bold, Ctrl/Cmd+Enter or a line of three hyphens for breaks. Use # and ## for headings, dash for bullets. Slide titles are the first line per section. Page setup can split slides on headings. Spreadsheet supports delimited text, quoted fields, simple Markdown and MediaWiki tables, and pasted HTML tables. Check automatically chosen separators in Page setup.

The editor saves one local draft (text, mode and theme) under localStorage `lawha.text.v1` on the current origin. Imports are temporary in memory, not written to the saved draft; Back to draft returns to the previous workspace. Download before closing. Settings are session-only. Browser clipboard permissions may require keyboard paste. No user files are sent to a server.

## Focus and conversion modes

- Focus (Ctrl/Cmd + .) leaves a writing sheet over the current theme landscape, with a small live page on screens 1240 px and wider. Esc returns.
- Keep layout accepts PPTX, HTML, PDF, DOCX and images, and creates HTML, PPTX, PDF, DOCX or PNG. Artwork is an image layer with live text above it. Not every object remains separately editable.
- Text only reflows words. PPTX titles come first; detected bullets and table rows are retained.
- HTML Designed pages keeps the Lawha design. HTML Clean text creates responsive semantic headings, lists and tables.
- tests/pages-check.html and tests/focus-check.html contain browser checks.

## Conversion scope

- Import DOCX, PPTX, XLSX, text PDFs, ODT, ODP, ODS, UTF-8 or BOM UTF-16 TXT, MD, CSV and TSV. PDF.js 4.10.38 needs a modern browser. Office files are read using local JSZip, SheetJS and XML parsers. Text is reflowed and formatting markers interpreted. No OCR, passwords, embedded objects, charts, formula recalculation or exact layout transfer in Text only. Reading order, ligatures, hidden content, tables, numbering, spacing and complex scripts need review. Visible worksheets are stacked as saved display values, not separate worksheets.
- Export DOCX/ODT, XLSX/ODS, editable PPTX or image-based ODP, PDF and system print. Direct jsPDF uses standard fonts and rasterizes unsupported lines. Print uses browser SVG text as an alternative. Print output varies by driver. A structural check reopens Office packages and parses key XML parts, or checks PDF signature and end marker. This is not schema validation or a fidelity test.
- Limits include 50 MiB input, 80 MB expanded archive, 500,000 characters, 15,000 lines, 500 document sections, 500 PDF pages for text, 120 pages for Keep layout, 100,000 imported worksheet cells, 120 exported slides (30 for ODP). Browser memory may impose lower limits.

## Modules and remaining checks

app.js and editor.js handle source and edits, office.js and convert.js handle imports, pages.js and live.js handle Keep layout and HTML, layout.js and ui.js create previews, print.js builds print/PDF pages and export.js packages downloads. Runtime libraries and Inter are in lib/.

Before release test actual Word, Excel, PowerPoint and LibreOffice files in those applications. Compare extracted text, page order, long tables, merged cells, leading zeros, multiline CSV, RTL and mixed scripts. Test scanned, password-protected and malformed files, PDF copy order, print margins, offline reload, draft restoration, memory limits and mobile clipboard behavior. No native Office compatibility certification.

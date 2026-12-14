# Lawha — text to Documents

Based on https://github.com/datakid/lawha beta (f2ae41a5654a16b2fe468d94e2b263096b81f95e), with a light terracotta workspace, folded L mark and Dune as the initial theme. Serve `/index.html` on HTTPS or localhost with JavaScript MIME types for .mjs. No build, account or backend. No public deployment URL. Local assets and a network-first service worker support repeat offline use. Bump the cache version in sw.js after changes.

## One workspace

Paste or type, or import one file with Import file or drag and drop. Review the source, choose Document, Spreadsheet, Slides or PDF, then download. The dropdown provides OpenDocument alternatives and PDF with the current layout. Standalone PDF uses document flow. Page setup includes print proof, paper size, margins, orientation and page ranges for PDF/printing. Use Ctrl/Cmd+B for bold, Ctrl/Cmd+Enter or a line of three hyphens for breaks. Use # and ## for headings, dash for bullets. Slide titles are the first line per section. Page setup can split slides on headings. Spreadsheet supports delimited text, quoted fields, simple Markdown and MediaWiki tables, and pasted HTML tables. Check automatically chosen separators in Page setup.

The editor saves one local draft (text, mode and theme) under localStorage `lawha.text.v1` on the current origin. Imports are temporary in memory, not written to the saved draft; Back to draft returns to the previous workspace. Download before closing. Settings are session-only. Browser clipboard permissions may require keyboard paste. No user files are sent to a server.

## Conversion scope

- Import DOCX, PPTX, XLSX, text PDFs, ODT, ODP, ODS, UTF-8 or BOM UTF-16 TXT, MD, CSV and TSV. PDF.js 4.10.38 needs a modern browser. Office files are read using local JSZip, SheetJS and XML parsers. Text is reflowed and formatting markers interpreted. No OCR, passwords, embedded objects, charts, formula recalculation or exact layout transfer. Reading order, ligatures, hidden content, tables, numbering, spacing and complex scripts need review. Visible worksheets are stacked as saved display values, not separate worksheets.
- Export DOCX/ODT, XLSX/ODS, editable PPTX or image-based ODP with slide text descriptions, PDF, UTF-8 Markdown source and system print. Markdown saves the exact editor text, not a rendered layout. ODP imports fall back to descriptions for slides without text paragraphs. Direct jsPDF uses standard fonts and rasterizes unsupported lines. Print uses browser SVG text as an alternative. Print output varies by driver. A structural check reopens Office packages and parses key XML parts, or checks PDF signature and end marker. This is not schema validation or a fidelity test.
- Limits include 20 MiB input, 80 MB expanded archive, 500,000 characters, 15,000 lines, 500 document sections, 300 input PDF pages, 100,000 imported worksheet cells, 120 exported slides (30 for ODP). Browser memory may impose lower limits.

## Modules and remaining checks

app.js and editor.js handle source and edits, office.js handles imports, layout.js and ui.js create previews, print.js builds print/PDF pages and export.js packages downloads. Runtime libraries and Inter are in lib/.

A browser smoke test exported and reimported sample text in all eight download formats. Before release test actual Word, Excel, PowerPoint and LibreOffice files in those applications. Compare extracted text, page order, long tables, merged cells, leading zeros, multiline CSV, RTL and mixed scripts. Test scanned, password-protected and malformed files, PDF copy order, print margins, offline reload, draft restoration, memory limits and mobile clipboard behavior. No native Office compatibility certification.

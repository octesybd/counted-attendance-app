import type { LanguageCode } from "../types";

export interface PrintPdfTableOptions {
  title: string;
  subtitle: string;
  columns: string[];
  rows: (string | number)[][];
  summaryLines?: string[];
  lang?: LanguageCode;
}

function escapeHtml(input: string | number): string {
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Generates a print-ready Unicode PDF using the browser's HarfBuzz + Noto Sans Bengali
 * text shaper via a hidden iframe (never uses window.open and avoids jsPDF Helvetica
 * glyph corruption for Bangla script).
 */
export function printUnicodePdfReport(opts: PrintPdfTableOptions): void {
  const {
    title,
    subtitle,
    columns,
    rows,
    summaryLines = [],
    lang = "bn",
  } = opts;

  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&family=Plus+Jakarta+Sans:wght@500;700&display=swap" rel="stylesheet" />
<style>
  @page { size: A4 landscape; margin: 14mm; }
  * { box-sizing: border-box; }
  body {
    font-family: 'Noto Sans Bengali', 'Plus Jakarta Sans', system-ui, sans-serif;
    color: #18181b;
    margin: 0;
    padding: 8px;
    line-height: 1.5;
  }
  .header {
    border-bottom: 2px solid #0f766e;
    padding-bottom: 10px;
    margin-bottom: 14px;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 16px;
  }
  h1 { margin: 0; font-size: 18px; font-weight: 700; color: #09090b; }
  .sub { margin-top: 3px; font-size: 11px; color: #52525b; }
  .brand { font-size: 11px; font-weight: 600; color: #0f766e; white-space: nowrap; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th {
    background: #0f766e;
    color: #ffffff;
    text-align: left;
    padding: 7px 8px;
    font-weight: 600;
    border: 1px solid #0f766e;
  }
  td {
    padding: 6px 8px;
    border: 1px solid #e4e4e7;
    vertical-align: top;
  }
  tr:nth-child(even) td { background: #fafafa; }
  .summary {
    margin-top: 14px;
    padding: 10px 12px;
    background: #f4f4f5;
    border: 1px solid #e4e4e7;
    border-radius: 6px;
    font-size: 11px;
  }
  .summary div { margin: 2px 0; }
  .footer {
    margin-top: 16px;
    font-size: 10px;
    color: #71717a;
    display: flex;
    justify-content: space-between;
  }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${escapeHtml(title)}</h1>
      <div class="sub">${escapeHtml(subtitle)}</div>
    </div>
    <div class="brand">Counted · Powered by Octesy</div>
  </div>
  <table>
    <thead>
      <tr>${columns.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr>
    </thead>
    <tbody>
      ${rows.map((r) => `<tr>${r.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")}
    </tbody>
  </table>
  ${
    summaryLines.length > 0
      ? `<div class="summary">${summaryLines.map((line) => `<div>${escapeHtml(line)}</div>`).join("")}</div>`
      : ""
  }
  <div class="footer">
    <span>Counted — ${lang === "bn" ? "প্রতিজন কর্মী। প্রতিটি ঘণ্টা।" : "Every One. Every hour."}</span>
    <span>${lang === "bn" ? "পাওয়ার্ড বাই অক্টেসি (Octesy)" : "Powered by Octesy"}</span>
  </div>
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.setAttribute("aria-hidden", "true");
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 1500);
    }
  };

  window.setTimeout(triggerPrint, 350);
}

import * as pdfjs from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';
import { isSpreadsheetFile, parseSpreadsheet, sheetToRecordText } from '@/utils/spreadsheetParser';
pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;
export async function readPDFLocal(file: File, progress?: (percent: number) => void) {
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: string[] = [];
  let ocr: Awaited<ReturnType<typeof import('tesseract.js')['createWorker']>> | null = null;
  try {
    for (let i=1; i<=pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const items = content.items.filter(item => 'str' in item).map(item => {
        const text = item as { str: string; transform: number[] };
        return { str: text.str, x: text.transform[4], y: text.transform[5] };
      }).sort((a,b) => Math.abs(b.y - a.y) > 4 ? b.y - a.y : a.x - b.x);
      let text = items.map((item, j) => `${j && Math.abs(item.y - items[j-1].y) > 4 ? '\n' : ' '}${item.str}`).join('').trim();
      if (text.length < 30) {
        if (!ocr) { const { createWorker } = await import('tesseract.js'); ocr = await createWorker('por+eng'); }
        const viewport = page.getViewport({ scale: 1.7 });
        const canvas = document.createElement('canvas'); canvas.width = viewport.width; canvas.height = viewport.height;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Não foi possível ler a imagem do PDF neste navegador.');
        await page.render({ canvas, canvasContext: context, viewport }).promise;
        text = (await ocr.recognize(canvas)).data.text.trim();
        canvas.width = 0; canvas.height = 0;
      }
      pages.push(text); page.cleanup(); progress?.(Math.round(i / pdf.numPages * 70));
    }
    const text = pages.join('\n\n').trim();
    if (text.length < 30) throw new Error('PDF sem texto legível, mesmo após reconhecimento local. Envie uma versão mais nítida.');
    return text;
  } finally { await ocr?.terminate(); await pdf.destroy(); }
}
export async function readDocumentLocal(file: File) {
  if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') return readPDFLocal(file);
  if (isSpreadsheetFile(file)) return (await parseSpreadsheet(file)).map(s => `[PLANILHA] ${s.name}\n${sheetToRecordText(s).join('\n')}`).join('\n\n');
  if (/\.epub$/i.test(file.name)) {
    const { default: JSZip } = await import('jszip');
    const zip = await JSZip.loadAsync(await file.arrayBuffer());
    const documents = Object.values(zip.files).filter(f => /\.(xhtml|html|htm)$/i.test(f.name));
    const texts = await Promise.all(documents.map(async f => {
      const doc = new DOMParser().parseFromString(await f.async('string'), 'text/html');
      doc.querySelectorAll('script,style').forEach(el => el.remove());
      return doc.body.textContent || '';
    }));
    if (!texts.length) throw new Error('EPUB sem capítulos legíveis.');
    return texts.join('\n\n');
  }
  return file.text();
}

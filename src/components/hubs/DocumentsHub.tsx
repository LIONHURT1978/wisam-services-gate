import React, { useState } from 'react';
import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import JSZip from 'jszip';
import {
  FileText,
  Layers,
  Scissors,
  RotateCw,
  Stamp,
  Image as ImageIcon,
  ScanText,
  FileSpreadsheet,
  Download,
  Loader2,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { authFetch } from '../../lib/firebase';
import {
  downloadBlob,
  exportToCsv,
  exportToDocx,
  exportToExcel,
  exportToTxt,
  printPlainTextAsPdf,
  printTableAsPdf,
} from '../../lib/exportUtils';

type DocTool =
  | 'merge'
  | 'split'
  | 'manage'
  | 'watermark'
  | 'optimize'
  | 'img2pdf'
  | 'imgconvert'
  | 'ocr'
  | 'create_doc'
  | 'create_sheet';

export const DocumentsHub: React.FC = () => {
  const { isRtl, showToast, consumeAiCredits, logUsage } = useApp();
  const [tool, setTool] = useState<DocTool>('merge');
  const [busy, setBusy] = useState(false);

  // Merge PDF state
  const [mergeFiles, setMergeFiles] = useState<File[]>([]);

  // Single PDF state (split, manage, watermark, optimize)
  const [singlePdf, setSinglePdf] = useState<File | null>(null);
  const [pdfPageCount, setPdfPageCount] = useState<number>(0);
  const [splitRange, setSplitRange] = useState('1-1');
  const [rotateAngle, setRotateAngle] = useState<90 | 180 | 270>(90);
  const [deletePages, setDeletePages] = useState('');
  const [watermarkText, setWatermarkText] = useState('WISAM SERVICES');
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.25);

  // Images to PDF state
  const [imgFiles, setImgFiles] = useState<File[]>([]);

  // Image converter state
  const [convImage, setConvImage] = useState<File | null>(null);
  const [convFormat, setConvFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/webp');
  const [convQuality, setConvQuality] = useState(0.8);
  const [convMaxWidth, setConvMaxWidth] = useState(1280);
  const [convPreview, setConvPreview] = useState<{ url: string; size: number; origSize: number; ext: string } | null>(null);

  // OCR state
  const [ocrFile, setOcrFile] = useState<File | null>(null);
  const [ocrText, setOcrText] = useState('');

  // Create Word / TXT / PDF state
  const [docTitle, setDocTitle] = useState(isRtl ? 'مستند جديد' : 'New Document');
  const [docBody, setDocBody] = useState(
    isRtl
      ? 'اكتب هنا محتوى المستند الرسمي أو التقرير أو المذكرة لتصديره بصيغة Word (.docx) أو PDF أو TXT.'
      : 'Write your official document, report, or memo here to export as Word (.docx), PDF, or TXT.'
  );

  // Create Excel / CSV / PDF Table state
  const [sheetTitle, setSheetTitle] = useState(isRtl ? 'جدول البيانات' : 'Data Table');
  const [sheetRaw, setSheetRaw] = useState(
    isRtl
      ? 'المنتج,الكمية,السعر\nجهاز لابتوب,5,750000\nطابعة ليزرية,3,240000\nشاشة مكتبية,4,310000'
      : 'Item,Qty,Price\nLaptop,5,750000\nLaser Printer,3,240000\nMonitor,4,310000'
  );

  const tools: { id: DocTool; labelAr: string; labelEn: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'merge', labelAr: 'دمج PDF', labelEn: 'Merge PDF', icon: Layers },
    { id: 'split', labelAr: 'تقسيم PDF', labelEn: 'Split PDF', icon: Scissors },
    { id: 'manage', labelAr: 'تدوير وحذف صفحات', labelEn: 'Rotate & Delete', icon: RotateCw },
    { id: 'watermark', labelAr: 'علامة مائية PDF', labelEn: 'Watermark PDF', icon: Stamp },
    { id: 'optimize', labelAr: 'ضغط وتحسين PDF', labelEn: 'Optimize PDF', icon: FileText },
    { id: 'img2pdf', labelAr: 'صور إلى PDF', labelEn: 'Images to PDF', icon: ImageIcon },
    { id: 'imgconvert', labelAr: 'ضغط وتحويل الصور', labelEn: 'Image Converter', icon: ImageIcon },
    { id: 'ocr', labelAr: 'استخراج النصوص OCR', labelEn: 'Arabic/EN OCR', icon: ScanText },
    { id: 'create_doc', labelAr: 'إنشاء Word / PDF / TXT', labelEn: 'Create Word/PDF', icon: FileText },
    { id: 'create_sheet', labelAr: 'إنشاء Excel / CSV / PDF', labelEn: 'Create Excel/CSV', icon: FileSpreadsheet },
  ];

  const handleLoadSinglePdf = async (file: File | null) => {
    setSinglePdf(file);
    setPdfPageCount(0);
    if (!file) return;
    try {
      const bytes = await file.arrayBuffer();
      const pdf = await PDFDocument.load(bytes);
      setPdfPageCount(pdf.getPageCount());
      setSplitRange(`1-${pdf.getPageCount()}`);
    } catch {
      showToast(isRtl ? 'تعذر قراءة ملف PDF. تأكد أنه غير محمي بكلمة مرور.' : 'Failed to read PDF file.', 'error');
    }
  };

  const handleMerge = async () => {
    if (mergeFiles.length < 2) {
      showToast(isRtl ? 'يرجى اختيار ملفين PDF على الأقل للدمج.' : 'Select at least 2 PDF files.', 'error');
      return;
    }
    setBusy(true);
    try {
      const merged = await PDFDocument.create();
      for (const f of mergeFiles) {
        const bytes = await f.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const copied = await merged.copyPages(doc, doc.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const out = await merged.save();
      downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), `wisam-merged-${Date.now()}.pdf`);
      await logUsage('usage', 'documents', 'دمج ملفات PDF', mergeFiles.length);
      showToast(isRtl ? 'تم دمج الملفات وتنزيل PDF بنجاح!' : 'PDFs merged and downloaded!', 'success');
    } catch {
      showToast(isRtl ? 'حدث خطأ أثناء دمج ملفات PDF.' : 'Failed to merge PDFs.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSplitRange = async (asZipEachPage = false) => {
    if (!singlePdf) return;
    setBusy(true);
    try {
      const src = await PDFDocument.load(await singlePdf.arrayBuffer());
      const total = src.getPageCount();
      if (asZipEachPage) {
        const zip = new JSZip();
        for (let i = 0; i < total; i++) {
          const out = await PDFDocument.create();
          const [p] = await out.copyPages(src, [i]);
          out.addPage(p);
          const bytes = await out.save();
          zip.file(`page-${i + 1}.pdf`, bytes);
        }
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(zipBlob, `wisam-split-pages-${Date.now()}.zip`);
        await logUsage('usage', 'documents', 'تقسيم PDF إلى صفحات منفصلة (ZIP)', total);
        showToast(isRtl ? 'تم تقسيم جميع الصفحات وتنزيل ملف ZIP!' : 'All pages split into ZIP!', 'success');
      } else {
        const [sRaw, eRaw] = splitRange.split('-');
        const start = Math.max(1, parseInt(sRaw || '1', 10));
        const end = Math.min(total, parseInt(eRaw || String(start), 10));
        const indices: number[] = [];
        for (let i = start; i <= end; i++) indices.push(i - 1);
        const out = await PDFDocument.create();
        const copied = await out.copyPages(src, indices);
        copied.forEach((p) => out.addPage(p));
        const bytes = await out.save();
        downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `wisam-pages-${start}-${end}.pdf`);
        await logUsage('usage', 'documents', `استخراج صفحات PDF (${start}-${end})`);
        showToast(isRtl ? 'تم استخراج الصفحات وتنزيل الملف!' : 'Extracted pages downloaded!', 'success');
      }
    } catch {
      showToast(isRtl ? 'تعذر تقسيم ملف PDF.' : 'Failed to split PDF.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleManagePdf = async () => {
    if (!singlePdf) return;
    setBusy(true);
    try {
      const src = await PDFDocument.load(await singlePdf.arrayBuffer());
      const deleteSet = new Set(
        deletePages
          .split(',')
          .map((n) => parseInt(n.trim(), 10))
          .filter((n) => !Number.isNaN(n))
      );
      const out = await PDFDocument.create();
      const total = src.getPageCount();
      const keepIndices: number[] = [];
      for (let i = 1; i <= total; i++) {
        if (!deleteSet.has(i)) keepIndices.push(i - 1);
      }
      if (keepIndices.length === 0) {
        showToast(isRtl ? 'لا يمكن حذف جميع الصفحات.' : 'Cannot delete all pages.', 'error');
        setBusy(false);
        return;
      }
      const copied = await out.copyPages(src, keepIndices);
      copied.forEach((p) => {
        p.setRotation(degrees((p.getRotation().angle + rotateAngle) % 360));
        out.addPage(p);
      });
      const bytes = await out.save();
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `wisam-edited-${Date.now()}.pdf`);
      await logUsage('usage', 'documents', 'تدوير وحذف صفحات PDF');
      showToast(isRtl ? 'تم تعديل الصفحات وتنزيل الملف!' : 'PDF updated and downloaded!', 'success');
    } catch {
      showToast(isRtl ? 'تعذر تعديل ملف PDF.' : 'Failed to modify PDF.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleWatermark = async () => {
    if (!singlePdf) return;
    setBusy(true);
    try {
      const doc = await PDFDocument.load(await singlePdf.arrayBuffer());
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const text = watermarkText.trim() || 'WISAM SERVICES';
      for (const page of doc.getPages()) {
        const { width, height } = page.getSize();
        page.drawText(text, {
          x: width * 0.18,
          y: height * 0.45,
          size: Math.min(48, width * 0.08),
          font,
          color: rgb(0.11, 0.25, 0.58),
          opacity: watermarkOpacity,
          rotate: degrees(35),
        });
      }
      const bytes = await doc.save();
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `wisam-watermarked-${Date.now()}.pdf`);
      await logUsage('usage', 'documents', 'إضافة علامة مائية على PDF');
      showToast(isRtl ? 'تمت إضافة العلامة المائية وتنزيل الملف!' : 'Watermark applied and downloaded!', 'success');
    } catch {
      showToast(isRtl ? 'استخدم أحرفاً لاتينية للعلامة المائية داخل PDF.' : 'Watermark supports Latin text inside PDF streams.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleOptimizePdf = async () => {
    if (!singlePdf) return;
    setBusy(true);
    try {
      const doc = await PDFDocument.load(await singlePdf.arrayBuffer());
      doc.setTitle('');
      doc.setAuthor('');
      doc.setSubject('');
      doc.setKeywords([]);
      doc.setProducer('WISAM SERVICES');
      doc.setCreator('WISAM SERVICES');
      const bytes = await doc.save({ useObjectStreams: true });
      const origKb = (singlePdf.size / 1024).toFixed(1);
      const newKb = (bytes.length / 1024).toFixed(1);
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `wisam-optimized-${Date.now()}.pdf`);
      await logUsage('usage', 'documents', 'تحسين وضغط PDF');
      showToast(
        isRtl ? `تم التحسين: من ${origKb} KB إلى ${newKb} KB` : `Optimized: ${origKb} KB → ${newKb} KB`,
        'success'
      );
    } catch {
      showToast(isRtl ? 'تعذر ضغط ملف PDF.' : 'Failed to optimize PDF.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleImagesToPdf = async () => {
    if (!imgFiles.length) return;
    setBusy(true);
    try {
      const pdf = await PDFDocument.create();
      for (const file of imgFiles) {
        const bytes = await file.arrayBuffer();
        const isPng = file.type === 'image/png';
        const img = isPng ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
        const page = pdf.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      }
      const out = await pdf.save();
      downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), `wisam-images-${Date.now()}.pdf`);
      await logUsage('usage', 'documents', 'تحويل الصور إلى PDF', imgFiles.length);
      showToast(isRtl ? 'تم تحويل الصور إلى ملف PDF بنجاح!' : 'Images converted to PDF!', 'success');
    } catch {
      showToast(isRtl ? 'يرجى استخدام صور JPG أو PNG فقط.' : 'Please use JPG or PNG images only.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleConvertImage = async () => {
    if (!convImage) return;
    setBusy(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(convImage);
      });
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = dataUrl;
      });
      const scale = img.width > convMaxWidth ? convMaxWidth / img.width : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      if (convFormat === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Blob failed'))), convFormat, convQuality);
      });
      const ext = convFormat === 'image/png' ? 'png' : convFormat === 'image/webp' ? 'webp' : 'jpg';
      const url = URL.createObjectURL(blob);
      setConvPreview({ url, size: blob.size, origSize: convImage.size, ext });
      await logUsage('usage', 'documents', `تحويل صورة إلى ${ext.toUpperCase()}`);
      showToast(isRtl ? 'تمت معالجة الصورة بنجاح!' : 'Image processed successfully!', 'success');
    } catch {
      showToast(isRtl ? 'تعذرت معالجة الصورة.' : 'Failed to process image.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleOcr = async () => {
    if (!ocrFile) return;
    const allowed = await consumeAiCredits(2, 'استخراج النصوص OCR');
    if (!allowed) return;
    setBusy(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(ocrFile);
      });
      const res = await authFetch('/api/ai/ocr', {
        method: 'POST',
        body: JSON.stringify({
          dataBase64: base64,
          mimeType: ocrFile.type,
          language: isRtl ? 'ar' : 'en',
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'OCR failed');
      setOcrText(data.text || '');
      showToast(isRtl ? 'تم استخراج النص بنجاح!' : 'Text extracted successfully!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'OCR error', 'error');
    } finally {
      setBusy(false);
    }
  };

  const parseSheetRows = () => {
    const lines = sheetRaw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 1) return { headers: [], objects: [], matrix: [] as string[][] };
    const matrix = lines.map((l) => l.split(',').map((c) => c.trim()));
    const headers = matrix[0];
    const body = matrix.slice(1);
    const objects = body.map((row) => {
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h || `col_${i + 1}`] = row[i] ?? '';
      });
      return obj;
    });
    return { headers, objects, matrix: body };
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
          {isRtl ? '01. مركز المستندات والملفات' : '01. Documents & Files Hub'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {isRtl
            ? 'أدوات حقيقية لمعالجة ملفات PDF والصور واستخراج النصوص العربية OCR وإنشاء ملفات Word وExcel وCSV.'
            : 'Real tools for PDF manipulation, image conversion, Arabic/English OCR, Word, Excel, and CSV generation.'}
        </p>
      </div>

      {/* Tool selector bar */}
      <div className="flex flex-wrap gap-2">
        {tools.map((t) => {
          const Icon = t.icon;
          const active = tool === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTool(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white dark:bg-[#0F172A] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-500/50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{isRtl ? t.labelAr : t.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tool Panel */}
      <div className="p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-5">
        {tool === 'merge' && (
          <>
            <h2 className="text-lg font-bold">{isRtl ? 'دمج ملفات PDF' : 'Merge PDF Files'}</h2>
            <p className="text-xs text-slate-500">{isRtl ? 'اختر ملفين أو أكثر ليتم دمجها بنفس الترتيب وتنزيل ملف واحد.' : 'Pick 2 or more PDFs to merge into one document.'}</p>
            <input
              type="file"
              accept="application/pdf"
              multiple
              onChange={(e) => setMergeFiles((prev) => [...prev, ...Array.from(e.target.files || [])])}
              className="block w-full text-sm file:me-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 dark:file:bg-blue-950/60 file:text-blue-700 dark:file:text-blue-300 file:font-semibold"
            />
            {mergeFiles.length > 0 && (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                {mergeFiles.map((f, idx) => (
                  <li key={`${f.name}-${idx}`} className="px-4 py-2.5 flex items-center justify-between text-sm">
                    <span className="truncate">{idx + 1}. {f.name}</span>
                    <button
                      onClick={() => setMergeFiles((p) => p.filter((_, i) => i !== idx))}
                      className="text-rose-500 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              disabled={busy || mergeFiles.length < 2}
              onClick={() => void handleMerge()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{isRtl ? 'دمج وتنزيل PDF' : 'Merge & Download PDF'}</span>
            </button>
          </>
        )}

        {(tool === 'split' || tool === 'manage' || tool === 'watermark' || tool === 'optimize') && (
          <>
            <h2 className="text-lg font-bold">
              {tool === 'split' && (isRtl ? 'تقسيم ملف PDF' : 'Split PDF')}
              {tool === 'manage' && (isRtl ? 'تدوير وحذف صفحات PDF' : 'Rotate & Delete Pages')}
              {tool === 'watermark' && (isRtl ? 'إضافة علامة مائية على PDF' : 'Add PDF Watermark')}
              {tool === 'optimize' && (isRtl ? 'ضغط وتحسين PDF' : 'Optimize PDF')}
            </h2>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => void handleLoadSinglePdf(e.target.files?.[0] || null)}
              className="block w-full text-sm file:me-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 dark:file:bg-blue-950/60 file:text-blue-700 dark:file:text-blue-300 file:font-semibold"
            />
            {singlePdf && (
              <p className="text-xs text-slate-500 font-mono">
                {singlePdf.name} · {pdfPageCount} {isRtl ? 'صفحة' : 'pages'} · {(singlePdf.size / 1024).toFixed(1)} KB
              </p>
            )}

            {tool === 'split' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5">{isRtl ? 'نطاق الصفحات (مثال: 1-3)' : 'Page Range (e.g. 1-3)'}</label>
                  <input
                    value={splitRange}
                    onChange={(e) => setSplitRange(e.target.value)}
                    className="w-48 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono"
                  />
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    disabled={busy || !singlePdf}
                    onClick={() => void handleSplitRange(false)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                  >
                    {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    <span>{isRtl ? 'استخراج النطاق' : 'Extract Range'}</span>
                  </button>
                  <button
                    disabled={busy || !singlePdf}
                    onClick={() => void handleSplitRange(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isRtl ? 'فصل كل صفحة (ZIP)' : 'Split Every Page (ZIP)'}</span>
                  </button>
                </div>
              </div>
            )}

            {tool === 'manage' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
                  <div>
                    <label className="block text-xs font-medium mb-1.5">{isRtl ? 'زاوية التدوير' : 'Rotate Angle'}</label>
                    <select
                      value={rotateAngle}
                      onChange={(e) => setRotateAngle(Number(e.target.value) as 90 | 180 | 270)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                    >
                      <option value={90}>90°</option>
                      <option value={180}>180°</option>
                      <option value={270}>270°</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1.5">{isRtl ? 'حذف صفحات (مثال: 2, 4)' : 'Delete Pages (e.g. 2, 4)'}</label>
                    <input
                      value={deletePages}
                      onChange={(e) => setDeletePages(e.target.value)}
                      placeholder="2, 4"
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono"
                    />
                  </div>
                </div>
                <button
                  disabled={busy || !singlePdf}
                  onClick={() => void handleManagePdf()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>{isRtl ? 'تطبيق وتنزيل PDF' : 'Apply & Download PDF'}</span>
                </button>
              </div>
            )}

            {tool === 'watermark' && (
              <div className="space-y-4 max-w-lg">
                <div>
                  <label className="block text-xs font-medium mb-1.5">{isRtl ? 'نص العلامة المائية (أحرف لاتينية)' : 'Watermark Text'}</label>
                  <input
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">{isRtl ? 'الشفافية' : 'Opacity'}: {Math.round(watermarkOpacity * 100)}%</label>
                  <input
                    type="range"
                    min={0.1}
                    max={0.8}
                    step={0.05}
                    value={watermarkOpacity}
                    onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <button
                  disabled={busy || !singlePdf}
                  onClick={() => void handleWatermark()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>{isRtl ? 'إضافة العلامة المائية وتنزيل' : 'Apply Watermark'}</span>
                </button>
              </div>
            )}

            {tool === 'optimize' && (
              <button
                disabled={busy || !singlePdf}
                onClick={() => void handleOptimizePdf()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>{isRtl ? 'ضغط وتحسين وتنزيل PDF' : 'Optimize & Download PDF'}</span>
              </button>
            )}
          </>
        )}

        {tool === 'img2pdf' && (
          <>
            <h2 className="text-lg font-bold">{isRtl ? 'تحويل الصور إلى PDF' : 'Convert Images to PDF'}</h2>
            <input
              type="file"
              accept="image/png,image/jpeg"
              multiple
              onChange={(e) => setImgFiles(Array.from(e.target.files || []))}
              className="block w-full text-sm file:me-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 dark:file:bg-blue-950/60 file:text-blue-700 dark:file:text-blue-300 file:font-semibold"
            />
            {imgFiles.length > 0 && (
              <p className="text-xs text-slate-500">{imgFiles.length} {isRtl ? 'صور محددة' : 'images selected'}</p>
            )}
            <button
              disabled={busy || imgFiles.length === 0}
              onClick={() => void handleImagesToPdf()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{isRtl ? 'إنشاء وتنزيل PDF' : 'Build & Download PDF'}</span>
            </button>
          </>
        )}

        {tool === 'imgconvert' && (
          <>
            <h2 className="text-lg font-bold">{isRtl ? 'ضغط وتغيير حجم وتحويل صيغ الصور' : 'Image Resize, Compress & Convert'}</h2>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                setConvImage(e.target.files?.[0] || null);
                setConvPreview(null);
              }}
              className="block w-full text-sm file:me-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 dark:file:bg-blue-950/60 file:text-blue-700 dark:file:text-blue-300 file:font-semibold"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl">
              <div>
                <label className="block text-xs font-medium mb-1">{isRtl ? 'الصيغة الناتجة' : 'Output Format'}</label>
                <select
                  value={convFormat}
                  onChange={(e) => setConvFormat(e.target.value as 'image/jpeg' | 'image/png' | 'image/webp')}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="image/webp">WEBP</option>
                  <option value="image/jpeg">JPG</option>
                  <option value="image/png">PNG</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">{isRtl ? 'أقصى عرض (px)' : 'Max Width (px)'}</label>
                <input
                  type="number"
                  min={200}
                  max={4000}
                  value={convMaxWidth}
                  onChange={(e) => setConvMaxWidth(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">{isRtl ? 'الجودة' : 'Quality'}: {Math.round(convQuality * 100)}%</label>
                <input
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.05}
                  value={convQuality}
                  onChange={(e) => setConvQuality(Number(e.target.value))}
                  className="w-full mt-2"
                />
              </div>
            </div>
            <button
              disabled={busy || !convImage}
              onClick={() => void handleConvertImage()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
              <span>{isRtl ? 'معالجة الصورة' : 'Process Image'}</span>
            </button>
            {convPreview && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                  {(convPreview.origSize / 1024).toFixed(1)} KB → {(convPreview.size / 1024).toFixed(1)} KB (.{convPreview.ext})
                </p>
                <img src={convPreview.url} alt="Converted preview" className="max-h-64 rounded-lg border border-slate-200 dark:border-slate-700" />
                <a
                  href={convPreview.url}
                  download={`wisam-image-${Date.now()}.${convPreview.ext}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-blue-700 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'تنزيل الصورة الجديدة' : 'Download Image'}</span>
                </a>
              </div>
            )}
          </>
        )}

        {tool === 'ocr' && (
          <>
            <h2 className="text-lg font-bold">{isRtl ? 'استخراج النصوص العربية والإنجليزية (OCR)' : 'Arabic & English OCR'}</h2>
            <p className="text-xs text-slate-500">
              {isRtl ? 'ارفع صورة مستند أو ملف PDF لاستخراج النص بدقة عالية (التكلفة: 2 رصيد ذكاء اصطناعي).' : 'Upload an image or PDF to extract text accurately (cost: 2 AI credits).'}
            </p>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              onChange={(e) => setOcrFile(e.target.files?.[0] || null)}
              className="block w-full text-sm file:me-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 dark:file:bg-blue-950/60 file:text-blue-700 dark:file:text-blue-300 file:font-semibold"
            />
            <button
              disabled={busy || !ocrFile}
              onClick={() => void handleOcr()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanText className="w-4 h-4" />}
              <span>{isRtl ? 'استخراج النص الآن' : 'Extract Text Now'}</span>
            </button>
            {ocrText && (
              <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <textarea
                  rows={10}
                  value={ocrText}
                  onChange={(e) => setOcrText(e.target.value)}
                  className="w-full p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm leading-relaxed"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => void exportToDocx(isRtl ? 'نص مستخرج OCR' : 'OCR Output', ocrText, 'wisam-ocr.docx', isRtl)}
                    className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    {isRtl ? 'تصدير Word (.docx)' : 'Export Word'}
                  </button>
                  <button
                    onClick={() => exportToTxt(ocrText, 'wisam-ocr.txt')}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    {isRtl ? 'تنزيل TXT' : 'Download TXT'}
                  </button>
                  <button
                    onClick={() => printPlainTextAsPdf(isRtl ? 'نص مستخرج OCR' : 'OCR Output', ocrText, isRtl)}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    {isRtl ? 'طباعة / PDF' : 'Print / PDF'}
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {tool === 'create_doc' && (
          <>
            <h2 className="text-lg font-bold">{isRtl ? 'إنشاء مستندات Word وPDF وTXT' : 'Create Word, PDF & TXT'}</h2>
            <div>
              <label className="block text-xs font-medium mb-1.5">{isRtl ? 'عنوان المستند' : 'Document Title'}</label>
              <input
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">{isRtl ? 'المحتوى' : 'Content'}</label>
              <textarea
                rows={10}
                value={docBody}
                onChange={(e) => setDocBody(e.target.value)}
                className="w-full p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm leading-relaxed"
              />
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={async () => {
                  await exportToDocx(docTitle, docBody, `${docTitle}.docx`, isRtl);
                  await logUsage('usage', 'documents', `تصدير Word: ${docTitle}`);
                  showToast(isRtl ? 'تم إنشاء وتنزيل ملف Word بنجاح!' : 'Word file downloaded!', 'success');
                }}
                className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
              >
                {isRtl ? 'تصدير Word (.docx)' : 'Export Word (.docx)'}
              </button>
              <button
                onClick={() => {
                  printPlainTextAsPdf(docTitle, docBody, isRtl);
                  void logUsage('usage', 'documents', `طباعة PDF: ${docTitle}`);
                }}
                className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium cursor-pointer"
              >
                {isRtl ? 'تصدير / طباعة PDF' : 'Export / Print PDF'}
              </button>
              <button
                onClick={() => {
                  exportToTxt(`${docTitle}\n\n${docBody}`, `${docTitle}.txt`);
                  void logUsage('usage', 'documents', `تصدير TXT: ${docTitle}`);
                }}
                className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium cursor-pointer"
              >
                {isRtl ? 'تنزيل TXT' : 'Download TXT'}
              </button>
            </div>
          </>
        )}

        {tool === 'create_sheet' && (
          <>
            <h2 className="text-lg font-bold">{isRtl ? 'إنشاء ملفات Excel وCSV وتقرير PDF' : 'Create Excel, CSV & PDF Table'}</h2>
            <div>
              <label className="block text-xs font-medium mb-1.5">{isRtl ? 'اسم الجدول' : 'Sheet Title'}</label>
              <input
                value={sheetTitle}
                onChange={(e) => setSheetTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">
                {isRtl ? 'البيانات بصيغة صفوف مفصولة بفواصل (الصف الأول للعناوين)' : 'Comma-separated rows (first line is headers)'}
              </label>
              <textarea
                rows={8}
                value={sheetRaw}
                onChange={(e) => setSheetRaw(e.target.value)}
                className="w-full p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono"
              />
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={() => {
                  const { objects } = parseSheetRows();
                  if (!objects.length) return;
                  exportToExcel(objects, sheetTitle, `${sheetTitle}.xlsx`);
                  void logUsage('usage', 'documents', `تصدير Excel: ${sheetTitle}`);
                  showToast(isRtl ? 'تم إنشاء ملف Excel بنجاح!' : 'Excel file downloaded!', 'success');
                }}
                className="px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
              >
                {isRtl ? 'تصدير Excel (.xlsx)' : 'Export Excel (.xlsx)'}
              </button>
              <button
                onClick={() => {
                  const { objects } = parseSheetRows();
                  if (!objects.length) return;
                  exportToCsv(objects, `${sheetTitle}.csv`);
                  void logUsage('usage', 'documents', `تصدير CSV: ${sheetTitle}`);
                }}
                className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer"
              >
                {isRtl ? 'تصدير CSV (UTF-8)' : 'Export CSV'}
              </button>
              <button
                onClick={() => {
                  const { headers, matrix } = parseSheetRows();
                  if (!headers.length) return;
                  printTableAsPdf(sheetTitle, headers, matrix, undefined, isRtl);
                }}
                className="px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium cursor-pointer"
              >
                {isRtl ? 'Excel إلى PDF للطباعة' : 'Printable PDF'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

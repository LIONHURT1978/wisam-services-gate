import React, { useRef, useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import {
  Type,
  Square,
  Circle,
  Download,
  Trash2,
  RotateCw,
  Copy,
  Save,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { db } from '../../lib/firebase';
import { useApp } from '../../contexts/AppContext';
import { downloadBlob } from '../../lib/exportUtils';

interface CanvasElement {
  id: string;
  type: 'text' | 'rect' | 'circle';
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  color: string;
  text?: string;
  fontSize?: number;
  opacity?: number;
}

const TEMPLATES = [
  {
    id: 'social',
    labelAr: 'منشور سوشيال (1080×1080)',
    labelEn: 'Social Post',
    w: 540,
    h: 540,
    bg: '#0F172A',
    elements: [
      { id: 't1', type: 'rect' as const, x: 40, y: 40, w: 460, h: 460, rotation: 0, color: '#1E3A8A', opacity: 0.45 },
      { id: 't2', type: 'circle' as const, x: 350, y: 70, w: 120, h: 120, rotation: 0, color: '#6D28D9', opacity: 0.7 },
      { id: 't3', type: 'text' as const, x: 70, y: 200, w: 400, h: 80, rotation: 0, color: '#FFFFFF', text: 'عرض خاص — منصة وسام', fontSize: 34, opacity: 1 },
      { id: 't4', type: 'text' as const, x: 100, y: 280, w: 340, h: 50, rotation: 0, color: '#CBD5E1', text: 'كل خدماتك الرقمية في مكان واحد', fontSize: 20, opacity: 1 },
    ],
  },
  {
    id: 'cert',
    labelAr: 'شهادة تقدير',
    labelEn: 'Certificate',
    w: 640,
    h: 440,
    bg: '#FFFFFF',
    elements: [
      { id: 'c1', type: 'rect' as const, x: 20, y: 20, w: 600, h: 400, rotation: 0, color: '#1E3A8A', opacity: 0.08 },
      { id: 'c2', type: 'text' as const, x: 160, y: 75, w: 320, h: 50, rotation: 0, color: '#0F172A', text: 'شهادة شكر وتقدير', fontSize: 32, opacity: 1 },
      { id: 'c3', type: 'text' as const, x: 140, y: 175, w: 360, h: 50, rotation: 0, color: '#1D4ED8', text: 'الاسم الكامل للمكرّم', fontSize: 28, opacity: 1 },
      { id: 'c4', type: 'text' as const, x: 120, y: 255, w: 400, h: 60, rotation: 0, color: '#475569', text: 'تقديراً للجهود المتميزة والمشاركة الفاعلة', fontSize: 18, opacity: 1 },
    ],
  },
  {
    id: 'card',
    labelAr: 'بطاقة عمل (Business Card)',
    labelEn: 'Business Card',
    w: 580,
    h: 340,
    bg: '#0B1221',
    elements: [
      { id: 'b1', type: 'rect' as const, x: 0, y: 0, w: 18, h: 340, rotation: 0, color: '#4F46E5', opacity: 1 },
      { id: 'b2', type: 'text' as const, x: 60, y: 100, w: 350, h: 50, rotation: 0, color: '#FFFFFF', text: 'أحمد العزاوي', fontSize: 30, opacity: 1 },
      { id: 'b3', type: 'text' as const, x: 60, y: 155, w: 350, h: 40, rotation: 0, color: '#A5B4FC', text: 'مدير مشاريع رقمية · بغداد', fontSize: 18, opacity: 1 },
      { id: 'b4', type: 'text' as const, x: 60, y: 245, w: 380, h: 40, rotation: 0, color: '#CBD5E1', text: '+964 770 000 0000 · info@wisam.iq', fontSize: 15, opacity: 1 },
    ],
  },
];

export const DesignStudioHub: React.FC = () => {
  const { firebaseUser, isRtl, showToast } = useApp();
  const [canvasSize, setCanvasSize] = useState({ w: 540, h: 540 });
  const [bgColor, setBgColor] = useState('#0F172A');
  const [elements, setElements] = useState<CanvasElement[]>(TEMPLATES[0].elements);
  const [selectedId, setSelectedId] = useState<string | null>(TEMPLATES[0].elements[2].id);
  const dragRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);

  const selected = elements.find((el) => el.id === selectedId) || null;

  const updateEl = (id: string, patch: Partial<CanvasElement>) => {
    setElements((prev) => prev.map((el) => (el.id === id ? { ...el, ...patch } : el)));
  };

  const applyTemplate = (tplId: string) => {
    const tpl = TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setCanvasSize({ w: tpl.w, h: tpl.h });
    setBgColor(tpl.bg);
    setElements(tpl.elements.map((e) => ({ ...e })));
    setSelectedId(tpl.elements[0]?.id || null);
  };

  const addElement = (type: CanvasElement['type']) => {
    const id = `el_${Date.now()}`;
    const newEl: CanvasElement =
      type === 'text'
        ? { id, type, x: 120, y: 120, w: 260, h: 50, rotation: 0, color: '#FFFFFF', text: isRtl ? 'نص جديد' : 'New Text', fontSize: 24, opacity: 1 }
        : { id, type, x: 140, y: 140, w: 140, h: 120, rotation: 0, color: type === 'circle' ? '#6D28D9' : '#1D4ED8', opacity: 0.9 };
    setElements((prev) => [...prev, newEl]);
    setSelectedId(id);
  };

  const handlePointerDown = (e: React.PointerEvent, el: CanvasElement) => {
    e.stopPropagation();
    setSelectedId(el.id);
    dragRef.current = { id: el.id, startX: e.clientX, startY: e.clientY, origX: el.x, origY: el.y };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    updateEl(dragRef.current.id, {
      x: Math.round(dragRef.current.origX + dx),
      y: Math.round(dragRef.current.origY + dy),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const moveLayer = (dir: 1 | -1) => {
    if (!selectedId) return;
    setElements((prev) => {
      const idx = prev.findIndex((e) => e.id === selectedId);
      if (idx === -1) return prev;
      const next = idx + dir;
      if (next < 0 || next >= prev.length) return prev;
      const arr = [...prev];
      const [item] = arr.splice(idx, 1);
      arr.splice(next, 0, item);
      return arr;
    });
  };

  const exportPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvasSize.w * 2;
    canvas.height = canvasSize.h * 2;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(2, 2);
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvasSize.w, canvasSize.h);
    for (const el of elements) {
      ctx.save();
      ctx.globalAlpha = el.opacity ?? 1;
      const cx = el.x + el.w / 2;
      const cy = el.y + el.h / 2;
      ctx.translate(cx, cy);
      ctx.rotate((el.rotation * Math.PI) / 180);
      if (el.type === 'rect') {
        ctx.fillStyle = el.color;
        ctx.fillRect(-el.w / 2, -el.h / 2, el.w, el.h);
      } else if (el.type === 'circle') {
        ctx.fillStyle = el.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, el.w / 2, el.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (el.type === 'text') {
        ctx.fillStyle = el.color;
        ctx.font = `700 ${el.fontSize || 24}px "IBM Plex Sans Arabic", Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.text || '', 0, 0);
      }
      ctx.restore();
    }
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, `wisam-design-${Date.now()}.png`);
        showToast(isRtl ? 'تم تصدير التصميم بصيغة PNG عالية الدقة!' : 'Design exported as PNG!', 'success');
      }
    }, 'image/png');
  };

  const handleSaveDraft = async () => {
    if (!firebaseUser) return;
    try {
      await addDoc(collection(db, 'users', firebaseUser.uid, 'records'), {
        ownerId: firebaseUser.uid,
        module: 'design',
        category: 'template',
        title: `تصميم ${canvasSize.w}×${canvasSize.h}`,
        payload: { bgColor, canvasSize, elements },
        createdAt: serverTimestamp(),
      });
      showToast(isRtl ? 'تم حفظ مسودة التصميم في حسابك.' : 'Design draft saved.', 'success');
    } catch {
      showToast(isRtl ? 'تعذر حفظ التصميم.' : 'Failed to save draft.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
            {isRtl ? '04. مركز التصميم والإبداع' : '04. Design Studio'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {isRtl
              ? 'اسحب العناصر لتغيير موضعها، عدّل الألوان والأحجام والتدوير، وصدّر التصميم بدقة عالية PNG.'
              : 'Drag elements, adjust colors, sizes, rotation, and export crisp high-DPI PNG designs.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => void handleSaveDraft()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-semibold cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isRtl ? 'حفظ المسودة' : 'Save Draft'}</span>
          </button>
          <button
            onClick={exportPng}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isRtl ? 'تصدير PNG' : 'Export PNG'}</span>
          </button>
        </div>
      </div>

      {/* Templates & Add tools */}
      <div className="flex flex-wrap items-center gap-2">
        {TEMPLATES.map((t) => (
          <button
            key={t.id}
            onClick={() => applyTemplate(t.id)}
            className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-xs font-medium hover:border-blue-500 cursor-pointer"
          >
            {isRtl ? t.labelAr : t.labelEn}
          </button>
        ))}
        <span className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-1" />
        <button onClick={() => addElement('text')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium cursor-pointer">
          <Type className="w-3.5 h-3.5" /> {isRtl ? 'نص' : 'Text'}
        </button>
        <button onClick={() => addElement('rect')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium cursor-pointer">
          <Square className="w-3.5 h-3.5" /> {isRtl ? 'مربع' : 'Rect'}
        </button>
        <button onClick={() => addElement('circle')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium cursor-pointer">
          <Circle className="w-3.5 h-3.5" /> {isRtl ? 'دائرة' : 'Circle'}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Canvas Workspace */}
        <div className="xl:col-span-8 p-6 rounded-2xl bg-slate-200/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 flex items-center justify-center overflow-auto min-h-[580px]">
          <div
            onClick={() => setSelectedId(null)}
            style={{ width: canvasSize.w, height: canvasSize.h, backgroundColor: bgColor }}
            className="relative shadow-2xl overflow-hidden shrink-0 select-none"
          >
            {elements.map((el) => {
              const isSel = el.id === selectedId;
              return (
                <div
                  key={el.id}
                  onPointerDown={(e) => handlePointerDown(e, el)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    position: 'absolute',
                    left: el.x,
                    top: el.y,
                    width: el.w,
                    height: el.h,
                    transform: `rotate(${el.rotation}deg)`,
                    opacity: el.opacity ?? 1,
                    backgroundColor: el.type === 'text' ? 'transparent' : el.color,
                    borderRadius: el.type === 'circle' ? '9999px' : '4px',
                    color: el.type === 'text' ? el.color : undefined,
                    fontSize: el.type === 'text' ? el.fontSize : undefined,
                    outline: isSel ? '2px dashed #38BDF8' : undefined,
                    outlineOffset: 2,
                    cursor: 'move',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    fontWeight: 700,
                    lineHeight: 1.3,
                  }}
                >
                  {el.type === 'text' ? el.text : null}
                </div>
              );
            })}
          </div>
        </div>

        {/* Properties Inspector */}
        <div className="xl:col-span-4 p-5 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="text-sm font-bold text-slate-950 dark:text-white">{isRtl ? 'خصائص اللوحة والعنصر' : 'Properties'}</h2>

          <div>
            <label className="block text-xs font-medium mb-1">{isRtl ? 'لون الخلفية' : 'Canvas Background'}</label>
            <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="w-full h-9 rounded cursor-pointer" />
          </div>

          {!selected ? (
            <p className="text-xs text-slate-500 pt-2">
              {isRtl ? 'انقر على أي عنصر داخل اللوحة لتعديل نصه أو حجمه أو لونه أو تدويره.' : 'Click any element on the canvas to edit its properties.'}
            </p>
          ) : (
            <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
              {selected.type === 'text' && (
                <>
                  <div>
                    <label className="block text-xs font-medium mb-1">{isRtl ? 'النص' : 'Text'}</label>
                    <input
                      value={selected.text || ''}
                      onChange={(e) => updateEl(selected.id, { text: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{isRtl ? 'حجم الخط' : 'Font Size'}: {selected.fontSize}px</label>
                    <input
                      type="range"
                      min={12}
                      max={72}
                      value={selected.fontSize || 24}
                      onChange={(e) => updateEl(selected.id, { fontSize: Number(e.target.value) })}
                      className="w-full"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium mb-1">{isRtl ? 'اللون' : 'Color'}</label>
                <input
                  type="color"
                  value={selected.color}
                  onChange={(e) => updateEl(selected.id, { color: e.target.value })}
                  className="w-full h-9 rounded cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">{isRtl ? 'العرض' : 'Width'}</label>
                  <input
                    type="number"
                    value={selected.w}
                    onChange={(e) => updateEl(selected.id, { w: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">{isRtl ? 'الارتفاع' : 'Height'}</label>
                  <input
                    type="number"
                    value={selected.h}
                    onChange={(e) => updateEl(selected.id, { h: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1 flex items-center gap-1">
                  <RotateCw className="w-3 h-3" /> {isRtl ? 'التدوير' : 'Rotation'}: {selected.rotation}°
                </label>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={selected.rotation}
                  onChange={(e) => updateEl(selected.id, { rotation: Number(e.target.value) })}
                  className="w-full"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">{isRtl ? 'الشفافية' : 'Opacity'}: {Math.round((selected.opacity ?? 1) * 100)}%</label>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={selected.opacity ?? 1}
                  onChange={(e) => updateEl(selected.id, { opacity: Number(e.target.value) })}
                  className="w-full"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  onClick={() => moveLayer(1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" /> {isRtl ? 'للأمام' : 'Front'}
                </button>
                <button
                  onClick={() => moveLayer(-1)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" /> {isRtl ? 'للخلف' : 'Back'}
                </button>
                <button
                  onClick={() => {
                    const dup = { ...selected, id: `el_${Date.now()}`, x: selected.x + 20, y: selected.y + 20 };
                    setElements((p) => [...p, dup]);
                    setSelectedId(dup.id);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> {isRtl ? 'تكرار' : 'Duplicate'}
                </button>
                <button
                  onClick={() => {
                    setElements((p) => p.filter((e) => e.id !== selected.id));
                    setSelectedId(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-rose-50 dark:bg-rose-950/40 text-rose-600 text-xs cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> {isRtl ? 'حذف' : 'Delete'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

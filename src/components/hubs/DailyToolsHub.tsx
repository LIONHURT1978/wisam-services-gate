import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';
import { Download, RefreshCw, Copy, Check } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';

type ToolTab = 'qr' | 'barcode' | 'currency' | 'finance' | 'dates' | 'units' | 'password' | 'colors' | 'text';

export const DailyToolsHub: React.FC = () => {
  const { isRtl } = useApp();
  const [tab, setTab] = useState<ToolTab>('qr');

  // QR
  const [qrInput, setQrInput] = useState('https://wisam.services');
  const [qrDataUrl, setQrDataUrl] = useState('');

  // Barcode
  const [bcInput, setBcInput] = useState('WISAM2027001');
  const bcRef = useRef<SVGSVGElement | null>(null);

  // Currency
  const [fxRates, setFxRates] = useState<Record<string, number> | null>(null);
  const [fxMeta, setFxMeta] = useState<{ source: string; updatedAt: string } | null>(null);
  const [fxError, setFxError] = useState('');
  const [fxAmount, setFxAmount] = useState('100');
  const [fxFrom, setFxFrom] = useState('USD');
  const [fxTo, setFxTo] = useState('IQD');

  // Finance
  const [principal, setPrincipal] = useState('1000000');
  const [ratePct, setRatePct] = useState('10');
  const [months, setMonths] = useState('12');

  // Dates & Age
  const [dateA, setDateA] = useState('1998-05-15');
  const [dateB, setDateB] = useState(new Date().toISOString().slice(0, 10));

  // Units
  const [unitVal, setUnitVal] = useState('10');
  const [unitType, setUnitType] = useState<'km_mi' | 'kg_lb' | 'c_f' | 'm_ft'>('km_mi');

  // Password
  const [pwLen, setPwLen] = useState(16);
  const [pwOut, setPwOut] = useState('');
  const [pwCopied, setPwCopied] = useState(false);

  // Colors
  const [baseHex, setBaseHex] = useState('#1D4ED8');

  // Text tools
  const [txtInput, setTxtInput] = useState('');

  useEffect(() => {
    void QRCode.toDataURL(qrInput || ' ', { width: 280, margin: 2 }).then(setQrDataUrl).catch(() => undefined);
  }, [qrInput]);

  useEffect(() => {
    if (tab === 'barcode' && bcRef.current && bcInput.trim()) {
      try {
        JsBarcode(bcRef.current, bcInput.trim(), { format: 'CODE128', width: 2, height: 70, displayValue: true });
      } catch {
        // invalid barcode char
      }
    }
  }, [tab, bcInput]);

  const fetchRates = async () => {
    setFxError('');
    try {
      const res = await fetch('/api/currency/rates');
      const data = (await res.json()) as { rates?: Record<string, number>; source?: string; updatedAt?: string; error?: string };
      if (!res.ok || !data.rates) throw new Error(data.error || 'Failed');
      setFxRates(data.rates);
      setFxMeta({ source: data.source || '', updatedAt: data.updatedAt || '' });
    } catch (err) {
      setFxError(err instanceof Error ? err.message : 'Unable to load rates');
    }
  };

  useEffect(() => {
    if (tab === 'currency' && !fxRates && !fxError) {
      void fetchRates();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%&*';
    const arr = new Uint32Array(pwLen);
    crypto.getRandomValues(arr);
    setPwOut(Array.from(arr, (n) => chars[n % chars.length]).join(''));
    setPwCopied(false);
  };

  const diffDays = Math.abs(Math.floor((new Date(dateB).getTime() - new Date(dateA).getTime()) / (1000 * 60 * 60 * 24)));
  const ageYears = Math.floor(diffDays / 365.25);

  const convertUnit = (v: number) => {
    if (unitType === 'km_mi') return `${(v * 0.621371).toFixed(3)} mi`;
    if (unitType === 'kg_lb') return `${(v * 2.20462).toFixed(3)} lb`;
    if (unitType === 'c_f') return `${((v * 9) / 5 + 32).toFixed(2)} °F`;
    return `${(v * 3.28084).toFixed(3)} ft`;
  };

  const p = Number(principal || 0);
  const r = Number(ratePct || 0);
  const m = Math.max(1, Number(months || 1));
  const discountVal = (p * r) / 100;
  const totalWithTax = p + discountVal;
  const monthlyInstallment = totalWithTax / m;

  const fxResult = (() => {
    if (!fxRates || !fxRates[fxFrom] || !fxRates[fxTo]) return 0;
    const usdVal = Number(fxAmount || 0) / fxRates[fxFrom];
    return usdVal * fxRates[fxTo];
  })();

  const tabs: { id: ToolTab; ar: string; en: string }[] = [
    { id: 'qr', ar: 'QR Code', en: 'QR Code' },
    { id: 'barcode', ar: 'Barcode', en: 'Barcode' },
    { id: 'currency', ar: 'تحويل العملات', en: 'Currency' },
    { id: 'finance', ar: 'أقساط وخصم وضريبة', en: 'Loans/Tax' },
    { id: 'dates', ar: 'العمر والتواريخ', en: 'Dates & Age' },
    { id: 'units', ar: 'وحدات القياس', en: 'Units' },
    { id: 'password', ar: 'كلمات المرور', en: 'Passwords' },
    { id: 'colors', ar: 'مولد الألوان', en: 'Colors' },
    { id: 'text', ar: 'أدوات النصوص', en: 'Text Tools' },
  ];

  const hexShades = [0.2, 0.4, 0.6, 0.8, 1];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-950 dark:text-white">
          {isRtl ? '08. الأدوات اليومية' : '08. Daily Utilities'}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {isRtl ? 'QR، Barcode، تحويل عملات مباشر، حساب الأقساط والخصومات، العمر، الوحدات، كلمات المرور والنصوص.' : 'QR, Barcode, live FX, loans/taxes, age/date diff, unit converter, passwords & text tools.'}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
              tab === t.id ? 'bg-blue-700 text-white border-blue-700' : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-800'
            }`}
          >
            {isRtl ? t.ar : t.en}
          </button>
        ))}
      </div>

      <div className="p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 max-w-2xl space-y-4">
        {tab === 'qr' && (
          <>
            <h2 className="text-base font-bold">{isRtl ? 'مولد QR Code' : 'QR Code Generator'}</h2>
            <input value={qrInput} onChange={(e) => setQrInput(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            {qrDataUrl && (
              <div className="space-y-3">
                <img src={qrDataUrl} alt="QR Code" className="w-56 h-56 rounded-lg border border-slate-200 bg-white p-2" />
                <a href={qrDataUrl} download="wisam-qr.png" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold">
                  <Download className="w-3.5 h-3.5" /> {isRtl ? 'تنزيل PNG' : 'Download PNG'}
                </a>
              </div>
            )}
          </>
        )}

        {tab === 'barcode' && (
          <>
            <h2 className="text-base font-bold">{isRtl ? 'مولد Barcode (CODE128)' : 'Barcode Generator'}</h2>
            <input value={bcInput} onChange={(e) => setBcInput(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono" />
            <div className="p-4 bg-white rounded-lg inline-block border border-slate-200">
              <svg ref={bcRef} />
            </div>
          </>
        )}

        {tab === 'currency' && (
          <>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">{isRtl ? 'تحويل العملات (مباشر)' : 'Live Currency Converter'}</h2>
              <button onClick={() => void fetchRates()} className="inline-flex items-center gap-1 text-xs text-blue-700 dark:text-indigo-400 cursor-pointer">
                <RefreshCw className="w-3.5 h-3.5" /> {isRtl ? 'تحديث' : 'Refresh'}
              </button>
            </div>
            {fxError ? (
              <p className="text-sm text-rose-600">{fxError}</p>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input type="number" value={fxAmount} onChange={(e) => setFxAmount(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono" />
                  <select value={fxFrom} onChange={(e) => setFxFrom(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono">
                    {Object.keys(fxRates || { USD: 1, IQD: 1310 }).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select value={fxTo} onChange={(e) => setFxTo(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono">
                    {Object.keys(fxRates || { IQD: 1310, USD: 1 }).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <p className="text-2xl font-bold font-mono tabular-nums text-blue-700 dark:text-indigo-400">
                    {fxRates ? fxResult.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '—'} {fxTo}
                  </p>
                  {fxMeta && (
                    <p className="text-[11px] text-slate-500 mt-1">
                      {isRtl ? 'المصدر:' : 'Source:'} {fxMeta.source} · {fxMeta.updatedAt}
                    </p>
                  )}
                </div>
              </>
            )}
          </>
        )}

        {tab === 'finance' && (
          <>
            <h2 className="text-base font-bold">{isRtl ? 'حاسبة الأقساط والخصومات والضرائب والنسب' : 'Installment, Discount & Tax Calculator'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><label className="text-xs block mb-1">{isRtl ? 'المبلغ' : 'Amount'}</label><input type="number" value={principal} onChange={(e) => setPrincipal(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono" /></div>
              <div><label className="text-xs block mb-1">{isRtl ? 'النسبة %' : 'Rate %'}</label><input type="number" value={ratePct} onChange={(e) => setRatePct(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono" /></div>
              <div><label className="text-xs block mb-1">{isRtl ? 'عدد الأشهر' : 'Months'}</label><input type="number" value={months} onChange={(e) => setMonths(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono" /></div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900"><p className="text-[11px] text-slate-500">{isRtl ? 'قيمة النسبة' : 'Percent Value'}</p><p className="font-mono font-bold mt-1">{discountVal.toLocaleString()}</p></div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900"><p className="text-[11px] text-slate-500">{isRtl ? 'بعد الخصم' : 'After Discount'}</p><p className="font-mono font-bold mt-1">{(p - discountVal).toLocaleString()}</p></div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900"><p className="text-[11px] text-slate-500">{isRtl ? 'مع الضريبة/الفائدة' : 'With Tax/Interest'}</p><p className="font-mono font-bold mt-1">{totalWithTax.toLocaleString()}</p></div>
              <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/40"><p className="text-[11px] text-blue-700 dark:text-indigo-300">{isRtl ? 'القسط الشهري' : 'Monthly'}</p><p className="font-mono font-bold text-blue-700 dark:text-indigo-300 mt-1">{Math.round(monthlyInstallment).toLocaleString()}</p></div>
            </div>
          </>
        )}

        {tab === 'dates' && (
          <>
            <h2 className="text-base font-bold">{isRtl ? 'حساب العمر والفرق بين تاريخين' : 'Age & Date Difference'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="date" value={dateA} onChange={(e) => setDateA(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono" />
              <input type="date" value={dateB} onChange={(e) => setDateB(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono" />
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 font-mono tabular-nums text-sm space-y-1">
              <p><strong>{isRtl ? 'الفرق بالأيام:' : 'Days:'}</strong> {diffDays.toLocaleString()}</p>
              <p><strong>{isRtl ? 'السنوات التقريبية / العمر:' : 'Approx Years / Age:'}</strong> {ageYears}</p>
            </div>
          </>
        )}

        {tab === 'units' && (
          <>
            <h2 className="text-base font-bold">{isRtl ? 'محول وحدات القياس' : 'Unit Converter'}</h2>
            <div className="grid grid-cols-2 gap-3">
              <input type="number" value={unitVal} onChange={(e) => setUnitVal(e.target.value)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono" />
              <select value={unitType} onChange={(e) => setUnitType(e.target.value as typeof unitType)} className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm">
                <option value="km_mi">KM → Miles</option>
                <option value="kg_lb">KG → Pounds</option>
                <option value="c_f">°C → °F</option>
                <option value="m_ft">Meters → Feet</option>
              </select>
            </div>
            <p className="text-2xl font-bold font-mono text-blue-700 dark:text-indigo-400">{convertUnit(Number(unitVal || 0))}</p>
          </>
        )}

        {tab === 'password' && (
          <>
            <h2 className="text-base font-bold">{isRtl ? 'مولد كلمات المرور القوية' : 'Secure Password Generator'}</h2>
            <label className="block text-xs">{isRtl ? 'الطول:' : 'Length:'} {pwLen}</label>
            <input type="range" min={8} max={36} value={pwLen} onChange={(e) => setPwLen(Number(e.target.value))} className="w-full" />
            <button onClick={generatePassword} className="px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-semibold cursor-pointer">{isRtl ? 'توليد كلمة مرور' : 'Generate'}</button>
            {pwOut && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                <code className="flex-1 font-mono text-sm break-all">{pwOut}</code>
                <button
                  onClick={() => {
                    void navigator.clipboard.writeText(pwOut);
                    setPwCopied(true);
                  }}
                  className="p-1.5 text-slate-500 cursor-pointer"
                >
                  {pwCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            )}
          </>
        )}

        {tab === 'colors' && (
          <>
            <h2 className="text-base font-bold">{isRtl ? 'مولد لوحة الألوان' : 'Color Palette Generator'}</h2>
            <input type="color" value={baseHex} onChange={(e) => setBaseHex(e.target.value)} className="w-full h-10 rounded cursor-pointer" />
            <div className="grid grid-cols-5 gap-2">
              {hexShades.map((op) => (
                <div key={op} className="space-y-1 text-center">
                  <div className="h-16 rounded-lg border border-slate-200 dark:border-slate-700" style={{ backgroundColor: baseHex, opacity: op }} />
                  <p className="text-[11px] font-mono text-slate-500">{Math.round(op * 100)}%</p>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'text' && (
          <>
            <h2 className="text-base font-bold">{isRtl ? 'أدوات النصوص' : 'Text Utilities'}</h2>
            <textarea rows={5} value={txtInput} onChange={(e) => setTxtInput(e.target.value)} placeholder={isRtl ? 'الصق النص هنا...' : 'Paste text here...'} className="w-full p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm" />
            <p className="text-xs font-mono text-slate-500">
              {isRtl ? 'الأحرف:' : 'Chars:'} {txtInput.length} · {isRtl ? 'الكلمات:' : 'Words:'} {txtInput.trim() ? txtInput.trim().split(/\s+/).length : 0}
            </p>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setTxtInput((s) => s.replace(/\s+/g, ' ').trim())} className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">{isRtl ? 'إزالة المسافات الزائدة' : 'Clean Spaces'}</button>
              <button onClick={() => setTxtInput((s) => s.toUpperCase())} className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">UPPERCASE</button>
              <button onClick={() => setTxtInput((s) => s.toLowerCase())} className="px-3 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">lowercase</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

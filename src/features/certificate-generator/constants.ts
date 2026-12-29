import { CertificateField, CertificatePageSize, CertificateTemplate } from './types';

// Exact A4 & A5 Landscape dimensions (1in = 96px = 25.4mm = 72pt)
export const A4_LANDSCAPE_MM = { width: 297, height: 210 } as const;
export const A4_LANDSCAPE_PT = { width: 841.89, height: 595.28 } as const;
export const A4_PREVIEW_PX = { width: 1122.52, height: 793.7 } as const;

export const PAGE_SIZE_SPECS: Record<
  CertificatePageSize,
  {
    label: string;
    shortLabel: string;
    printSizeCss: string;
    mm: { width: number; height: number };
    pt: { width: number; height: number };
    previewPx: { width: number; height: number };
  }
> = {
  'a4-landscape': {
    label: 'A4 Landscape · 297 × 210 mm',
    shortLabel: 'A4 Landscape',
    printSizeCss: 'A4 landscape',
    mm: { width: 297, height: 210 },
    pt: { width: 841.89, height: 595.28 },
    previewPx: { width: 1122.52, height: 793.7 },
  },
  'a5-landscape': {
    label: 'A5 Landscape · 210 × 148 mm',
    shortLabel: 'A5 Landscape',
    printSizeCss: 'A5 landscape',
    mm: { width: 210, height: 148 },
    pt: { width: 595.28, height: 419.53 },
    previewPx: { width: 793.7, height: 559.37 },
  },
};

export const getPageSizeSpec = (pageSize?: CertificatePageSize) =>
  PAGE_SIZE_SPECS[pageSize || 'a4-landscape'];

export const CERTIFICATE_FONTS = [
  { label: 'Playfair Display (Serif)', value: '"Playfair Display", "Noto Sans Myanmar", serif' },
  { label: 'Noto Sans Myanmar (မြန်မာ)', value: '"Noto Sans Myanmar", "Plus Jakarta Sans", sans-serif' },
  { label: 'Padauk (မြန်မာ)', value: '"Padauk", "Noto Sans Myanmar", sans-serif' },
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", "Noto Sans Myanmar", sans-serif' },
  { label: 'Great Vibes (Script)', value: '"Great Vibes", "Playfair Display", cursive' },
  { label: 'Georgia (Classic Serif)', value: 'Georgia, "Noto Sans Myanmar", serif' },
  { label: 'Times New Roman / Tinos (Serif)', value: '"Times New Roman", "Tinos", "Noto Sans Myanmar", serif' },
] as const;

export const EXPORT_DPI_OPTIONS = [
  { label: 'Standard (150 DPI)', dpi: 150 },
  { label: 'High (200 DPI)', dpi: 200 },
  { label: 'Print Quality (300 DPI)', dpi: 300 },
] as const;

export const createDefaultFields = (): CertificateField[] => [
  {
    id: 'field-name',
    key: 'name',
    label: 'Recipient Name',
    text: 'Ma Su Myat Noe',
    x: 50,
    y: 47,
    maxWidth: 74,
    fontSize: 40,
    fontFamily: CERTIFICATE_FONTS[0].value,
    fontWeight: '700',
    fontStyle: 'normal',
    color: '#0f172a',
    align: 'center',
    letterSpacing: 0.5,
    visible: true,
  },
  {
    id: 'field-title',
    key: 'course',
    label: 'Award / Course Title',
    text: 'Outstanding Customer Service & Pharmacy Operations Training',
    x: 50,
    y: 61,
    maxWidth: 70,
    fontSize: 16,
    fontFamily: CERTIFICATE_FONTS[1].value,
    fontWeight: '500',
    fontStyle: 'normal',
    color: '#334155',
    align: 'center',
    letterSpacing: 0,
    visible: true,
  },
  {
    id: 'field-date',
    key: 'date',
    label: 'Date',
    text: '28 December 2026',
    x: 26,
    y: 78,
    maxWidth: 30,
    fontSize: 13,
    fontFamily: CERTIFICATE_FONTS[3].value,
    fontWeight: '600',
    fontStyle: 'normal',
    color: '#1e293b',
    align: 'center',
    letterSpacing: 0.2,
    visible: true,
  },
  {
    id: 'field-cert-no',
    key: 'certificate_no',
    label: 'Certificate No.',
    text: 'TGP-2026-001',
    x: 74,
    y: 78,
    maxWidth: 30,
    fontSize: 12,
    fontFamily: CERTIFICATE_FONTS[3].value,
    fontWeight: '600',
    fontStyle: 'normal',
    color: '#475569',
    align: 'center',
    letterSpacing: 0.8,
    visible: true,
  },
];

// Clean built-in A4 Landscape starter artwork encoded as SVG data URL (no external URLs)
const STARTER_CERTIFICATE_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="1123" height="794" viewBox="0 0 1123 794">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fdfcf8"/>
      <stop offset="50%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#f7f5ee"/>
    </linearGradient>
    <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#b8892a"/>
      <stop offset="50%" stop-color="#d4ad55"/>
      <stop offset="100%" stop-color="#9e7420"/>
    </linearGradient>
  </defs>
  <rect width="1123" height="794" fill="url(#bg)"/>
  <rect x="28" y="28" width="1067" height="738" fill="none" stroke="#1e293b" stroke-width="2.5"/>
  <rect x="40" y="40" width="1043" height="714" fill="none" stroke="url(#gold)" stroke-width="1.5"/>
  <!-- Corner ornaments -->
  <path d="M52 92 L52 52 L92 52" fill="none" stroke="url(#gold)" stroke-width="3"/>
  <path d="M1071 92 L1071 52 L1031 52" fill="none" stroke="url(#gold)" stroke-width="3"/>
  <path d="M52 702 L52 742 L92 742" fill="none" stroke="url(#gold)" stroke-width="3"/>
  <path d="M1071 702 L1071 742 L1031 742" fill="none" stroke="url(#gold)" stroke-width="3"/>
  <!-- Header text -->
  <text x="561.5" y="130" text-anchor="middle" font-family="Georgia, serif" font-size="14" letter-spacing="5" fill="#9e7420">TAUNGGYI PHARMACY</text>
  <text x="561.5" y="210" text-anchor="middle" font-family="Georgia, serif" font-size="48" font-weight="700" letter-spacing="4" fill="#0f172a">CERTIFICATE</text>
  <text x="561.5" y="246" text-anchor="middle" font-family="Georgia, serif" font-size="16" letter-spacing="6" fill="#475569">OF APPRECIATION</text>
  <line x1="411" y1="274" x2="712" y2="274" stroke="url(#gold)" stroke-width="1.5"/>
  <text x="561.5" y="316" text-anchor="middle" font-family="Georgia, serif" font-size="15" font-style="italic" fill="#64748b">This certificate is proudly presented to</text>
  <!-- Name baseline -->
  <line x1="250" y1="412" x2="873" y2="412" stroke="#cbd5e1" stroke-width="1.2"/>
  <text x="561.5" y="452" text-anchor="middle" font-family="Georgia, serif" font-size="14" fill="#64748b">in recognition of excellence in</text>
  <!-- Footer signature lines -->
  <line x1="175" y1="646" x2="410" y2="646" stroke="#94a3b8" stroke-width="1"/>
  <text x="292.5" y="670" text-anchor="middle" font-family="Georgia, serif" font-size="12" letter-spacing="2" fill="#64748b">DATE ISSUED</text>
  <!-- Center seal -->
  <circle cx="561.5" cy="638" r="38" fill="none" stroke="url(#gold)" stroke-width="2"/>
  <circle cx="561.5" cy="638" r="31" fill="#fdf8ec" stroke="url(#gold)" stroke-width="1"/>
  <text x="561.5" y="635" text-anchor="middle" font-family="Georgia, serif" font-size="10" font-weight="700" letter-spacing="1.5" fill="#9e7420">OFFICIAL</text>
  <text x="561.5" y="649" text-anchor="middle" font-family="Georgia, serif" font-size="9" letter-spacing="1.5" fill="#9e7420">SEAL</text>
  <line x1="713" y1="646" x2="948" y2="646" stroke="#94a3b8" stroke-width="1"/>
  <text x="830.5" y="670" text-anchor="middle" font-family="Georgia, serif" font-size="12" letter-spacing="2" fill="#64748b">CERTIFICATE NO.</text>
</svg>
`.trim();

export const createInternshipFields = (): CertificateField[] => [
  {
    id: 'field-name',
    key: 'name',
    label: 'Recipient Name',
    text: 'Nang Khin Hnin Yee',
    x: 50.3,
    y: 55.6,
    maxWidth: 56,
    fontSize: 33,
    fontFamily: CERTIFICATE_FONTS[6].value,
    fontWeight: '400',
    fontStyle: 'italic',
    color: '#000000',
    align: 'center',
    letterSpacing: 0,
    visible: true,
  },
  {
    id: 'field-nrc',
    key: 'nrc',
    label: 'NRC Number',
    text: '13/TAKANA(N)354030',
    x: 65.0,
    y: 63.1,
    maxWidth: 36,
    fontSize: 22,
    fontFamily: CERTIFICATE_FONTS[6].value,
    fontWeight: '400',
    fontStyle: 'italic',
    color: '#000000',
    align: 'center',
    letterSpacing: 0,
    visible: true,
  },
  {
    id: 'field-description',
    key: 'description',
    label: 'Description & Period',
    text: 'For successfully completing the Pharmacist Aid internship program\nThe internship was conducted between November 3, 2026 to December 7, 2026.',
    x: 50,
    y: 73.4,
    maxWidth: 76,
    fontSize: 18,
    fontFamily: CERTIFICATE_FONTS[6].value,
    fontWeight: '700',
    fontStyle: 'italic',
    color: '#000000',
    align: 'center',
    letterSpacing: 0,
    visible: true,
  },
];

export const createBirthdayA5Fields = (): CertificateField[] => [
  {
    id: 'field-month',
    key: 'month',
    label: 'Month',
    text: 'September',
    x: 75,
    y: 35.9,
    maxWidth: 22,
    fontSize: 16,
    fontFamily: CERTIFICATE_FONTS[6].value,
    fontWeight: '700',
    fontStyle: 'italic',
    color: '#670f73',
    align: 'center',
    letterSpacing: 0,
    visible: true,
  },
  {
    id: 'field-heading',
    key: 'heading',
    label: 'Heading',
    text: 'Happy Birthday',
    x: 27,
    y: 33,
    maxWidth: 44,
    fontSize: 38,
    fontFamily: CERTIFICATE_FONTS[4].value,
    fontWeight: '400',
    fontStyle: 'normal',
    color: '#ffffff',
    align: 'center',
    letterSpacing: 0.4,
    visible: true,
  },
  {
    id: 'field-name',
    key: 'name',
    label: 'Recipient Name',
    text: 'Ma Su Myat Noe',
    x: 27,
    y: 49,
    maxWidth: 44,
    fontSize: 22,
    fontFamily: CERTIFICATE_FONTS[0].value,
    fontWeight: '700',
    fontStyle: 'normal',
    color: '#670f73',
    align: 'center',
    letterSpacing: 0.2,
    visible: true,
  },
  {
    id: 'field-message',
    key: 'message',
    label: 'Birthday Wish',
    text: 'Wishing you a joyful year ahead filled with good health, happiness, and success.\n— Taunggyi Pharmacy Team',
    x: 27,
    y: 66,
    maxWidth: 40,
    fontSize: 11.5,
    fontFamily: CERTIFICATE_FONTS[1].value,
    fontWeight: '500',
    fontStyle: 'normal',
    color: '#ffffff',
    align: 'center',
    letterSpacing: 0,
    visible: true,
  },
];

export const INTERNSHIP_TEMPLATE: CertificateTemplate = {
  id: 'builtin-tgp-internship',
  name: 'Internship Certificate',
  pageSize: 'a4-landscape',
  backgroundUrl: '/assets/certificates/internship_certificate_blank.png?v=2',
  isBuiltIn: true,
  fields: createInternshipFields(),
  createdAt: '2026-12-28T00:00:00.000Z',
  updatedAt: '2026-12-28T00:00:00.000Z',
};

export const BIRTHDAY_A5_TEMPLATE: CertificateTemplate = {
  id: 'builtin-tgp-birthday-a5',
  name: 'Birthday Card (A5)',
  pageSize: 'a5-landscape',
  backgroundUrl: '/assets/certificates/birthday_card_a5_blank.png',
  isBuiltIn: true,
  fields: createBirthdayA5Fields(),
  createdAt: '2026-12-29T00:00:00.000Z',
  updatedAt: '2026-12-29T00:00:00.000Z',
};

export const CLASSIC_SAMPLE_TEMPLATE: CertificateTemplate = {
  id: 'builtin-tgp-classic',
  name: 'Classic Appreciation (Sample)',
  pageSize: 'a4-landscape',
  backgroundUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(STARTER_CERTIFICATE_SVG)}`,
  isBuiltIn: true,
  fields: createDefaultFields(),
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

export const BUILT_IN_TEMPLATE: CertificateTemplate = INTERNSHIP_TEMPLATE;
export const BUILT_IN_TEMPLATES: CertificateTemplate[] = [
  INTERNSHIP_TEMPLATE,
  BIRTHDAY_A5_TEMPLATE,
  CLASSIC_SAMPLE_TEMPLATE,
];

export const slugifyFieldKey = (label: string): string => {
  const cleaned = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || `field_${Date.now().toString(36)}`;
};

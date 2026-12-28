export type CertificateTextAlign = 'left' | 'center' | 'right';

export interface CertificateField {
  id: string;
  key: string;
  label: string;
  text: string;
  /** Horizontal anchor position as percentage of A4 landscape width (0–100) */
  x: number;
  /** Vertical center position as percentage of A4 landscape height (0–100) */
  y: number;
  /** Maximum text box width as percentage of A4 landscape width */
  maxWidth: number;
  /** Font size in typographic points (pt), matching A4 landscape (841.89 × 595.28 pt) */
  fontSize: number;
  fontFamily: string;
  fontWeight: '400' | '500' | '600' | '700';
  fontStyle: 'normal' | 'italic';
  color: string;
  align: CertificateTextAlign;
  letterSpacing: number;
  visible: boolean;
}

export interface CertificateTemplate {
  id: string;
  name: string;
  /** Data URL of the A4 landscape background artwork (PNG/JPG/WebP/SVG) */
  backgroundUrl: string;
  isBuiltIn?: boolean;
  fields: CertificateField[];
  createdAt: string;
  updatedAt: string;
}

export interface BatchRecipientRow {
  id: string;
  values: Record<string, string>;
}

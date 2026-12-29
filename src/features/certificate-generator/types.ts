export type CertificateTextAlign = 'left' | 'center' | 'right';

export type CertificatePageSize = 'a4-landscape' | 'a5-landscape';

export interface CertificateField {
  id: string;
  key: string;
  label: string;
  text: string;
  /** Horizontal anchor position as percentage of page width (0–100) */
  x: number;
  /** Vertical center position as percentage of page height (0–100) */
  y: number;
  /** Maximum text box width as percentage of page width */
  maxWidth: number;
  /** Font size in typographic points (pt), matching the template's real physical size */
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
  /** Physical print size; defaults to 'a4-landscape' for older saved templates */
  pageSize?: CertificatePageSize;
  /** Image URL or data URL of the background artwork (PNG/JPG/WebP/SVG) */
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

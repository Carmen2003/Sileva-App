export type QuestionType =
  | 'short_text'
  | 'long_text'
  | 'single_choice'
  | 'multiple_choice'
  | 'dropdown'
  | 'scale_1_5'
  | 'number'
  | 'date'
  | 'yes_no';

export type ViewMode = 'welcome' | 'interview' | 'admin' | 'preview';

export type AdminTab =
  | 'editor'
  | 'versions'
  | 'responses'
  | 'analysis'
  | 'abc'
  | 'firebase';

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface Section {
  id: string;
  name: string;
  description?: string;
  order: number;
  active: boolean;
}

export interface Question {
  id: string;
  code?: string;
  text: string;
  description?: string;
  type: QuestionType;
  options: string[];
  sectionId: string;
  order: number;
  active: boolean;
  required: boolean;
  maxSelect?: number;
  allowUnknown?: boolean;
  unknownLabel?: string;
  followUpLabel?: string;
  followUpTriggers?: string[];
  scaleMinLabel?: string;
  scaleMaxLabel?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FormVersion {
  id: string;
  versionNumber: number;
  createdAt: string;
  description: string;
  sections: Section[];
  questions: Question[];
}

export interface InterviewAnswer {
  value: string | number | string[] | null;
  followUp?: string;
  unknown?: boolean;
}

export interface AttachmentMeta {
  id: string;
  name: string;
  size: number;
  type: string;
  addedAt: string;
}

export interface Interview {
  id: string;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  status: 'in_progress' | 'completed';
  respondentName?: string;
  versionNumber: number;
  versionId: string;
  snapshotSections: Section[];
  snapshotQuestions: Question[];
  answers: Record<string, InterviewAnswer>;
  attachments?: AttachmentMeta[];
}

export interface ABCProduct {
  id: string;
  code: string;
  name: string;
  category: string;
  quantitySold: number;
  unitPrice: number;
  unitCost?: number;
  period: string;
}

export type ABCCriterion = 'value' | 'quantity' | 'profit';

export interface ABCThresholds {
  aMaxPercent: number;
  bMaxPercent: number;
}

export interface ABCRow extends ABCProduct {
  salesValue: number;
  profitValue: number | null;
  metricValue: number;
  sharePercent: number;
  cumulativePercent: number;
  classification: 'A' | 'B' | 'C';
  rank: number;
}

export interface AdminCredentialRecord {
  email: string;
  saltHex: string;
  hashHex: string;
  createdAt: string;
}

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  short_text: 'Respuesta corta',
  long_text: 'Respuesta larga',
  single_choice: 'Selección única',
  multiple_choice: 'Selección múltiple',
  dropdown: 'Lista desplegable',
  scale_1_5: 'Escala del 1 al 5',
  number: 'Número',
  date: 'Fecha',
  yes_no: 'Sí o No',
};

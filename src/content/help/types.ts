/** Блок контента справочного раздела. */
export type HelpBlock =
  | { type: 'p'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'code'; lang?: string; code: string }
  | { type: 'table'; head: string[]; rows: string[][] }
  | { type: 'note'; text: string };

export interface HelpEntry {
  /** Якорь в хэше: #help/<section>/<id>. */
  id: string;
  title: string;
  blocks: HelpBlock[];
}

export interface HelpSection {
  id: string;
  title: string;
  intro?: string;
  entries: HelpEntry[];
  /** Интерактивный раздел (каталог моделей): рендерится спец-компонентом, а не статическими записями. */
  interactive?: boolean;
}

export interface HelpContent {
  title: string;
  subtitle: string;
  searchPlaceholder: string;
  noResults: string;
  backToCalc: string;
  close: string;
  copyCommand: string;
  copied: string;
  resultsCount: (count: number) => string;
  sections: HelpSection[];
}
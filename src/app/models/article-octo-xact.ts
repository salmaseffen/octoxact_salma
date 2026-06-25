export interface ArticleOctoXact {
  itemCode: string;
  description: string;
  whsCode: string;
  sapStock: number;
  octoCount: number;
  confidence: number | null;
  confidenceRate?: number | null;
  photoUrl: string;
  status: 'NEW' | 'REVIEW' | 'APPROVED' | 'REJECTED';
  countDate?: string;
  site?: string;
  zone?: string;
  warehouse?: string;
  user?: string;
  category?: string;
}

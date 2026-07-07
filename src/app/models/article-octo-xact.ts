export interface ArticleOctoXact {
  // SAP standard fields
  Code?: string;
  Name?: string | null;
  DocEntry?: number;
  Canceled?: string;
  Object?: string;
  LogInst?: number | null;
  UserSign?: number;
  Transfered?: string;
  CreateDate?: string;
  CreateTime?: string;
  UpdateDate?: string;
  UpdateTime?: string;
  DataSource?: string;
  NaturalPer?: string;
  DPPStatus?: string;
  
  // SAP User Defined Fields (U_*)
  U_CountID?: string | null;
  U_Site?: string;
  U_Zone?: string;
  U_WarehouseCode?: string;
  U_Status?: string | null;
  U_ValidationDate?: string;
  U_ValidatedBy?: string | null;
  U_CreatedAt?: string;
  U_RejectionReason?: string | null;
  U_Quantity?: number;
  U_SAPDocNum?: string | null;
  
  // UI-specific fields (not in SAP)
  photoUrl?: string;
  confidence?: number | null;
  confidenceRate?: number | null;
  
  // Legacy field mappings for backward compatibility
  itemCode?: string;      // maps to Code
  description?: string;   // maps to Name
  whsCode?: string;       // maps to U_WarehouseCode
  sapStock?: number;      // maps to U_Quantity (SAP stock)
  octoCount?: number;     // OctoXact counted quantity
  countDate?: string;     // maps to U_CreatedAt
  site?: string;          // maps to U_Site
  zone?: string;          // maps to U_Zone
  warehouse?: string;     // maps to U_WarehouseCode
  user?: string;          // maps to U_ValidatedBy
  status?: 'NEW' | 'REVIEW' | 'APPROVED' | 'REJECTED'; // maps to U_Status
  category?: string;      // Additional category field
}

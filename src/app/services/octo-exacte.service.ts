import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface OctoExacte {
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
}

@Injectable({
  providedIn: 'root',
})
export class OctoExacteService {
  private baseUrl = environment.octoExacteUrl || 'https://192.168.1.248:50000/b1s/v1';

  constructor(private http: HttpClient) {}

  private getHttpOptions() {
    return {
      headers: new HttpHeaders({
        'Content-Type': 'application/json'
      }),
      withCredentials: true
    };
  }

  // GET - Retrieve all octoexacte records
  getAll(): Observable<any> {
    return this.http.get(`${this.baseUrl}/octoexacte`, this.getHttpOptions());
  }

  // GET - Retrieve single octoexacte record by DocEntry
  getByDocEntry(docEntry: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/octoexacte(${docEntry})`, this.getHttpOptions());
  }

  // GET - Retrieve by Code
  getByCode(code: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/octoexacte('${code}')`, this.getHttpOptions());
  }

  // POST - Create new octoexacte record
  create(data: OctoExacte): Observable<any> {
    return this.http.post(`${this.baseUrl}/octoexacte`, data, this.getHttpOptions());
  }

  // PATCH - Update existing octoexacte record by DocEntry
  update(docEntry: number, data: Partial<OctoExacte>): Observable<any> {
    return this.http.patch(`${this.baseUrl}/octoexacte(${docEntry})`, data, this.getHttpOptions());
  }

  // PATCH - Update by Code
  updateByCode(code: string, data: Partial<OctoExacte>): Observable<any> {
    return this.http.patch(`${this.baseUrl}/octoexacte('${code}')`, data, this.getHttpOptions());
  }

  // DELETE - Remove octoexacte record by DocEntry
  delete(docEntry: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/octoexacte(${docEntry})`, this.getHttpOptions());
  }

  // DELETE - Remove by Code
  deleteByCode(code: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}/octoexacte('${code}')`, this.getHttpOptions());
  }
}

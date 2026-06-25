import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface CountHistoryItem {
  itemCode: string;
  description?: string;
  count: number;
  confidence?: number | null;
  date: string;
}

@Injectable({
  providedIn: 'root'
})
export class CountHistoryApiService {
  private readonly baseUrl = `${environment.apiUrl}/history`;

  constructor(private http: HttpClient) {}

  getHistory(): Observable<CountHistoryItem[]> {
    return this.http.get<CountHistoryItem[]>(this.baseUrl);
  }

  saveEntry(entry: Omit<CountHistoryItem, 'date'>): Observable<any> {
    return this.http.post(this.baseUrl, entry);
  }

  clearHistory(): Observable<any> {
    return this.http.delete(this.baseUrl);
  }
}

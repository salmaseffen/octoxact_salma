import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class CountingService {
  private readonly baseUrl = environment.countingApiUrl;

  constructor(private http: HttpClient) {}

  countPipes(imageFile: File, itemCode?: string): Observable<any> {
    const formData = new FormData();
    formData.append('file', imageFile);
    formData.append('model_name', 'Pipes');
    if (itemCode) {
      formData.append('item_code', itemCode);
    }

    return this.http.post(`${this.baseUrl}/predict`, formData);
  }
}

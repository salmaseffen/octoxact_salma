import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { ArticleOctoXact } from '../models/article-octo-xact';

@Injectable({
  providedIn: 'root'
})
export class ArticleApiService {
  private readonly baseUrl = `${environment.apiUrl}/articles`;

  constructor(private http: HttpClient) {}

  getArticles(): Observable<ArticleOctoXact[]> {
    return this.http.get<ArticleOctoXact[]>(this.baseUrl).pipe(
      map((articles) =>
        (articles || []).map((a: ArticleOctoXact) => ({
          ...a,
          photoUrl:
            a && a.photoUrl
              ? (() => {
                  const raw = a.photoUrl as string;
                  if (raw.startsWith('/api/uploads')) {
                    return `${environment.backendUrl}${raw.replace(/^\/api/, '')}`;
                  }
                  if (raw.startsWith('/uploads')) {
                    return `${environment.backendUrl}${raw}`;
                  }
                  return raw;
                })()
              : a.photoUrl
        }))
      )
    );
  }

  saveArticles(articles: ArticleOctoXact[]): Observable<any> {
    return this.http.post(this.baseUrl, { articles });
  }

  updateArticle(article: ArticleOctoXact): Observable<any> {
    const itemCode = article.itemCode ?? article.Code ?? '';
    return this.http.put(`${this.baseUrl}/${encodeURIComponent(itemCode)}`, article);
  }

  uploadImage(itemCode: string, file: File): Observable<{ success: boolean; url: string }> {
    const formData = new FormData();
    formData.append('itemCode', itemCode);
    formData.append('file', file, file.name);
    return this.http.post<{ success: boolean; url: string }>(`${environment.apiUrl}/upload`, formData).pipe(
      map((resp) => ({
        ...resp,
        url: resp.url
          ? (() => {
              const raw = resp.url as string;
              const stripped = raw.startsWith('/api') ? raw.replace(/^\/api/, '') : raw;
              return stripped.startsWith('/uploads') ? `${environment.backendUrl}${stripped}` : raw;
            })()
          : resp.url
      }))
    );
  }

  clearArticles(): Observable<any> {
    return this.http.delete(this.baseUrl);
  }
}

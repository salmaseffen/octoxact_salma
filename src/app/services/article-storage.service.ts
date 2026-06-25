import { Injectable } from '@angular/core';
import { ArticleOctoXact } from '../models/article-octo-xact';

const STORAGE_KEY = 'octoxactArticles';

@Injectable({
  providedIn: 'root'
})
export class ArticleStorageService {
  loadArticles(): ArticleOctoXact[] {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    try {
      const articles = JSON.parse(raw) as ArticleOctoXact[];
      return Array.isArray(articles) ? articles : [];
    } catch (error) {
      console.error('Failed to parse stored articles', error);
      return [];
    }
  }

  saveArticles(articles: ArticleOctoXact[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(articles));
    } catch (error) {
      console.error('Failed to save articles to storage', error);
    }
  }

  clearArticles(): void {
    localStorage.removeItem(STORAGE_KEY);
  }
}

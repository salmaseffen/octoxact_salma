import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CountHistoryApiService, CountHistoryItem } from '../../services/count-history-api.service';

@Component({
  selector: 'app-historique',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './historique.component.html',
  styleUrls: ['./historique.component.css']
})
export class HistoriqueComponent implements OnInit {
  history: CountHistoryItem[] = [];
  isRefreshing = false;

  constructor(private router: Router, private historyApi: CountHistoryApiService) {}

  ngOnInit(): void {
    this.loadHistory();
  }

  loadHistory() {
    this.historyApi.getHistory().subscribe({
      next: (items) => {
        this.history = items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      },
      error: (error) => {
        console.error('Failed to load history', error);
        this.history = [];
      }
    });
  }

  clearHistory() {
    if (!confirm('Effacer tout l\'historique des comptages ?')) return;
    this.historyApi.clearHistory().subscribe({
      next: () => {
        this.history = [];
      },
      error: (error) => {
        console.error('Failed to clear history', error);
      }
    });
  }

  formatDate(iso?: string) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleString();
  }

  telechargerImage() {
    // Navigate to the main counting list where upload modal is available
    this.router.navigate(['/counting-list']);
  }
}

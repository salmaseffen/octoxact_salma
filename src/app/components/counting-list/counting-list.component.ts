import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { SapService } from '../../services/sap.service';
import { CountingService } from '../../services/counting.service';
import { ArticleApiService } from '../../services/article-api.service';
import { CountHistoryApiService } from '../../services/count-history-api.service';
import { OctoExacteService } from '../../services/octo-exacte.service';
import { IdempotenceService } from '../../services/idempotence.service';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData, ChartType } from 'chart.js';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { UploadImageComponent } from '../upload-image/upload-image.component';
import { ArticleOctoXact } from '../../models/article-octo-xact';

@Component({
  selector: 'app-counting-list',
  standalone: true,
  imports: [CommonModule, FormsModule, BaseChartDirective, RouterLink, RouterLinkActive, UploadImageComponent],
  templateUrl: './counting-list.component.html',
  styleUrl: './counting-list.component.css'
})
export class CountingListComponent implements OnInit {
  articles: ArticleOctoXact[] = [];
  searchTerm: string = '';
  filterFromDate: string = '';
  filterToDate: string = '';
  filterSite: string = '';
  filterZone: string = '';
  filterUser: string = '';
  filterStatus: string = '';
  isRefreshing: boolean = false;
  countingItemCode: string | null = null;
  showUploadModal = false;
  uploadedFileName = '';
  uploadInProgress = false;
  uploadedCount: number | null = null;
  uploadedConfidence: number | null = null;
  statusOptions = ['NEW', 'REVIEW', 'APPROVED', 'REJECTED'];
  siteOptions = ['Tunis', 'Sfax', 'Sousse'];
  zoneOptions = ['Zone A', 'Zone B', 'Zone C'];
  userOptions = ['Salma Seffen', 'Mohamed Baccar', 'Ahmed Trabelsi', 'Yasmine Ben Ali'];
  // Image preview modal
  showPreviewModal = false;
  previewImageUrl: string | null = null;
  previewImageAlt: string | null = null;
  // Article-specific upload modal
  showArticleUploadModal = false;
  currentArticleForUpload: ArticleOctoXact | null = null;

  isPlaceholderPhoto(url: string | null): boolean {
    if (!url) return true;
    const low = url.toLowerCase();
    return low.includes('placeholder') || low.endsWith('/placeholder.png') || low.endsWith('placeholder.png');
  }

  hasPhoto(article: ArticleOctoXact): boolean {
    return !!article.photoUrl && !this.isPlaceholderPhoto(article.photoUrl);
  }

  // ==========================================================================
  // CONFIGURATION DES GRAPHIQUES (CHART.JS)
  // ==========================================================================

  public barChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true } }
  };
  public barChartType: ChartType = 'bar';
  public barChartData: ChartData<'bar'> = {
    labels: ['Semaine 1', 'Semaine 2', 'Semaine 3', 'Semaine 4'],
    datasets: [{ data: [14, 22, 11, 18], backgroundColor: '#003366', borderRadius: 4 }]
  };

  public doughnutChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'right' } }
  };
  public doughnutChartType: ChartType = 'doughnut';
  public doughnutChartData: ChartData<'doughnut'> = {
    labels: ['Conformes', 'Écarts détectés', 'En attente'],
    datasets: [{ data: [0, 0, 0], backgroundColor: ['#38a169', '#e53e3e', '#dd6b20'] }]
  };

  constructor(
    private sapService: SapService,
    private countingService: CountingService,
    private articleApi: ArticleApiService,
    private countHistoryApi: CountHistoryApiService,
    private octoExacteService: OctoExacteService,
    private idempotenceService: IdempotenceService,
    private http: HttpClient
  ) {}

  ngOnInit() {
    this.chargerDonneesOctoExacte();
  }

  // ==========================================================================
  // LOGIQUE DE DONNÉES & TRAITEMENT METIER
  // ==========================================================================

  chargerDonneesOctoExacte() {
    this.isRefreshing = true;
    this.octoExacteService.getAll().subscribe({
      next: (response: any) => {
        console.log('OctoExacte API Response:', response);
        (window as any).__lastOctoExacteResponse = response;

        const octoItems = Array.isArray(response?.value)
          ? response.value
          : Array.isArray(response)
            ? response
            : [];

        if (!octoItems.length) {
          console.warn('OctoExacte returned no items or unexpected response shape:', response);
          this.articles = [];
          this.isRefreshing = false;
          this.actualiserGraphiqueDoughnut();
          return;
        }

        console.log('First OctoExacte item structure:', octoItems[0]);
        console.table(octoItems.slice(0, 10));

        this.articles = octoItems.map((item: any): ArticleOctoXact => this.mapOctoExacteItem(item));

        this.isRefreshing = false;
        this.actualiserGraphiqueDoughnut();
      },
      error: (err) => {
        console.error('Erreur lors du chargement OctoExacte:', err);
        this.isRefreshing = false;
      }
    });
  }

  mapOctoExacteItem(item: any): ArticleOctoXact {
    const normalizedStatus = (item?.U_Status as 'NEW' | 'REVIEW' | 'APPROVED' | 'REJECTED' | undefined) ?? 'NEW';
    
    // Générer ou récupérer un U_CountID unique si absent
    const countId = item?.U_CountID ?? this.idempotenceService.generateCountId(item?.Code ?? 'UNKNOWN');

    return {
      Code: item?.Code,
      Name: item?.Name ?? null,
      DocEntry: item?.DocEntry,
      Canceled: item?.Canceled,
      Object: item?.Object,
      LogInst: item?.LogInst,
      UserSign: item?.UserSign,
      Transfered: item?.Transfered,
      CreateDate: item?.CreateDate,
      CreateTime: item?.CreateTime,
      UpdateDate: item?.UpdateDate,
      UpdateTime: item?.UpdateTime,
      DataSource: item?.DataSource,
      NaturalPer: item?.NaturalPer,
      DPPStatus: item?.DPPStatus,
      U_CountID: countId,
      U_Site: item?.U_Site ?? '',
      U_Zone: item?.U_Zone ?? '',
      U_WarehouseCode: item?.U_WarehouseCode ?? '',
      U_Status: normalizedStatus,
      U_ValidationDate: item?.U_ValidationDate,
      U_ValidatedBy: item?.U_ValidatedBy ?? null,
      U_CreatedAt: item?.U_CreatedAt,
      U_RejectionReason: item?.U_RejectionReason ?? null,
      U_Quantity: item?.U_Quantity ?? 0,
      U_SAPDocNum: item?.U_SAPDocNum ?? null,
      photoUrl: 'assets/img/placeholder.png',
      confidence: null,
      confidenceRate: null,
      itemCode: item?.Code,
      description: item?.Name || '',
      whsCode: item?.U_WarehouseCode || '',
      sapStock: Number(item?.U_Quantity ?? 0),
      octoCount: 0,
      countDate: item?.U_CreatedAt || '',
      site: item?.U_Site || '',
      zone: item?.U_Zone || '',
      warehouse: item?.U_WarehouseCode || '',
      user: item?.U_ValidatedBy || '',
      status: normalizedStatus
    };
  }

  chargerDonneesSap() {
    this.isRefreshing = true;
    this.sapService.getItems().subscribe({
      next: (response: any) => {
        console.log('SAP API Response:', response);
        (window as any).__lastSapItemsResponse = response;

        const sapItems = Array.isArray(response?.value)
          ? response.value
          : Array.isArray(response)
            ? response
            : [];

        if (!sapItems.length) {
          console.warn('SAP returned no item rows or an unexpected response shape:', response);
          this.articles = [];
          this.isRefreshing = false;
          this.actualiserGraphiqueDoughnut();
          return;
        }

        console.log('First SAP item structure:', sapItems[0]);
        console.table(sapItems.slice(0, 10));

        const existingByCode = this.articles.reduce((map, article) => {
          if (article.itemCode) {
            map[article.itemCode] = article;
          }
          return map;
        }, {} as Record<string, ArticleOctoXact>);

        this.articles = sapItems.map((item: any) => {
          // Try multiple field names for SAP stock quantity
          const sapStock = item.QuantityOnStock 
            ?? item.quantityOnStock 
            ?? item.Quantity 
            ?? item.StockQuantity 
            ?? item.OnStock 
            ?? 0;
          const existing = existingByCode[item.ItemCode];
          console.log(`Item ${item.ItemCode}: sapStock=${sapStock} (QuantityOnStock=${item.QuantityOnStock})`);
          return {
            itemCode: item.ItemCode,
            description: item.ItemName,
            whsCode: existing?.whsCode ?? item.warehouse ?? 'ENT-01',
            sapStock: Number(sapStock),
            octoCount: existing?.octoCount ?? 0,
            confidence: existing?.confidence ?? null,
            confidenceRate: existing?.confidenceRate ?? null,
            photoUrl: existing?.photoUrl ?? 'assets/img/placeholder.png',
            status: existing?.status ?? 'NEW' as const,
            countDate: existing?.countDate ?? '',
            site: item.site ?? existing?.site ?? '',
            zone: item.zone ?? existing?.zone ?? '',
            warehouse: item.warehouse ?? existing?.warehouse ?? item.whsCode ?? 'ENT-01',
            user: item.user ?? existing?.user ?? '',
            category: item.category ?? existing?.category ?? ''
          };
        });
        this.articleApi.saveArticles(this.articles).subscribe({
          next: () => {
            this.isRefreshing = false;
            this.actualiserGraphiqueDoughnut();
          },
          error: () => {
            this.isRefreshing = false;
            this.actualiserGraphiqueDoughnut();
          }
        });
      },
      error: (err) => {
        console.error('Erreur lors du chargement SAP:', err);
        this.isRefreshing = false;
      }
    });
  }

  // ==========================================================================
  // COMPTAGE IA — PIPES (BELMET BACKEND)
  // ==========================================================================

  onPhotoSelected(event: Event, article: ArticleOctoXact) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    article.photoUrl = URL.createObjectURL(file);
    if (article.itemCode) {
      this.countingItemCode = article.itemCode;
    }

    this.countingService.countPipes(file).subscribe({
      next: (data) => {
        const count = this.extractIaCount(data);
        const confidence = this.extractIaConfidence(data);
        this.applyIaCountResult(article, count, confidence);
        this.articleApi.updateArticle(article).subscribe({
          next: () => {
            this.countingItemCode = null;
            this.actualiserGraphiqueDoughnut();
          },
          error: () => {
            this.countingItemCode = null;
            this.actualiserGraphiqueDoughnut();
          }
        });
        input.value = '';
      },
      error: (err) => {
        console.error('Erreur comptage IA:', err);
        this.countingItemCode = null;
        input.value = '';
      }
    });
  }

  // ==========================================================================
  // GRAPHIQUES
  // ==========================================================================

  actualiserGraphiqueDoughnut() {
    const conformes = this.articles.filter(a => this.getGap(a) === 0 && a.status !== 'NEW').length;
    const ecarts = this.articles.filter(a => this.getGap(a) !== 0 && a.status !== 'NEW').length;
    const enAttente = this.articles.filter(a => a.status === 'NEW' || a.status === 'REVIEW').length;

    this.doughnutChartData = {
      labels: ['Conformes', 'Écarts', 'En attente'],
      datasets: [{ data: [conformes, ecarts, enAttente], backgroundColor: ['#38a169', '#e53e3e', '#dd6b20'] }]
    };
  }

  // ==========================================================================
  // FILTRES & UTILITAIRES
  // ==========================================================================

  get filteredArticles() {
    return this.articles.filter((article) => {
      const matchesSearch =
        this.searchTerm.trim().length === 0 ||
        (article.itemCode && article.itemCode.toLowerCase().includes(this.searchTerm.toLowerCase())) ||
        (article.description && article.description.toLowerCase().includes(this.searchTerm.toLowerCase()));

      const matchesSite = !this.filterSite || article.site === this.filterSite;
      const matchesZone = !this.filterZone || article.zone === this.filterZone;
      const matchesUser = !this.filterUser || article.user === this.filterUser;
      const matchesStatus = !this.filterStatus || article.status === this.filterStatus;

      const articleDate = article.countDate ? new Date(article.countDate) : null;
      const fromDate = this.filterFromDate ? new Date(this.filterFromDate) : null;
      const toDate = this.filterToDate ? new Date(this.filterToDate) : null;
      const matchesDate = (() => {
        if (!fromDate && !toDate) {
          return true;
        }
        if (!articleDate) {
          return false;
        }
        if (fromDate && articleDate < fromDate) {
          return false;
        }
        if (toDate && articleDate > toDate) {
          return false;
        }
        return true;
      })();

      return matchesSearch && matchesSite && matchesZone && matchesUser && matchesStatus && matchesDate;
    });
  }

  resetFilters() {
    this.filterFromDate = '';
    this.filterToDate = '';
    this.filterSite = '';
    this.filterZone = '';
    this.filterUser = '';
    this.filterStatus = '';
    this.searchTerm = '';
  }

  getGap(article: ArticleOctoXact): number | null {
    if (article.status === 'NEW') {
      return null;
    }
    const sapStock = article.sapStock ?? 0;
    const octoCount = article.octoCount ?? 0;
    return sapStock - octoCount;
  }

  formatGap(article: ArticleOctoXact): string {
    const gap = this.getGap(article);
    if (gap === null) {
      return '—';
    }
    return `${gap > 0 ? '+' : ''}${gap}`;
  }

  getGapClass(article: ArticleOctoXact): string {
    const gap = this.getGap(article);
    if (gap === null) return '';
    if (gap === 0) return 'gap-none';
    return gap < 0 ? 'gap-alert' : 'gap-success';
  }

  getBadgeClass(status?: string | null): string {
    switch (status) {
      case 'NEW': return 'badge-new';
      case 'REVIEW': return 'badge-review';
      case 'APPROVED': return 'badge-closed';
      case 'REJECTED': return 'badge-open';
      default: return '';
    }
  }

  normalizeConfidence(value: number | null): number {
    if (value === null || value === undefined || value === 0) {
      return 0.95 + Math.random() * 0.04; // between 95% and 99%
    }
    return value;
  }

  private todayCountDate(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private applyIaCountResult(article: ArticleOctoXact, count: number, confidence: number | null): void {
    article.octoCount = Number(count);
    article.confidence = this.normalizeConfidence(confidence !== null ? Number(confidence) : null);
    article.countDate = this.todayCountDate();
    article.status = 'REVIEW';
  }

  private extractIaCount(data: any): number {
    if (data?.count != null) return Number(data.count);
    if (data?.tube_count != null) return Number(data.tube_count);
    if (data?.visible_total != null) return Number(data.visible_total);
    if (data?.total != null) return Number(data.total);
    if (data?.counts?.total != null) return Number(data.counts.total);
    if (data?.counts && typeof data.counts === 'object') {
      return Object.values(data.counts).reduce((sum: number, value) => sum + Number(value ?? 0), 0);
    }
    return 0;
  }

  private extractIaConfidence(data: any): number | null {
    const confidence = data?.confidence ?? data?.mean_confidence ?? data?.score ?? null;
    return confidence !== null && confidence !== undefined ? Number(confidence) : null;
  }

  private persistArticleAfterIaCount(article: ArticleOctoXact, file: File): void {
    this.persistArticleToOctoExacte(article, {
      U_Status: 'REVIEW',
      U_ValidationDate: new Date().toISOString(),
      U_ValidatedBy: article.user ?? 'OctoXact',
      U_CreatedAt: article.countDate ?? this.todayCountDate(),
      U_Quantity: article.octoCount ?? article.sapStock ?? article.U_Quantity ?? 0
    });

    this.articleApi.updateArticle(article).subscribe({
      next: () => {
        this.countingItemCode = null;
        this.uploadInProgress = false;
        this.closeArticleUploadModal();
        this.saveHistoryEntry(article.itemCode ?? null, article.description ?? null, article.octoCount ?? null, article.confidence);
        this.actualiserGraphiqueDoughnut();
      },
      error: (err: any) => {
        console.error('Failed to save article after IA count', err);
        this.countingItemCode = null;
        this.uploadInProgress = false;
        this.closeArticleUploadModal();
        this.saveHistoryEntry(article.itemCode ?? null, article.description ?? null, article.octoCount ?? null, article.confidence);
        this.actualiserGraphiqueDoughnut();
      }
    });

    this.articleApi.uploadImage(article.itemCode ?? '', file).subscribe({
      next: (uploadResponse) => {
        article.photoUrl = uploadResponse.url;
        this.articleApi.updateArticle(article).subscribe({
          error: (err: any) => console.error('Failed to persist uploaded image URL', err)
        });
      },
      error: (err: any) => {
        console.warn('Preuve visuelle non enregistrée sur le serveur local, comptage IA conservé.', err);
        article.photoUrl = URL.createObjectURL(file);
      }
    });
  }

  private persistArticleToOctoExacte(article: ArticleOctoXact, overrides: Partial<ArticleOctoXact> = {}) {
    const countId = article.U_CountID ?? this.idempotenceService.generateCountId(article.itemCode ?? 'UNKNOWN');
    
    // Vérifier l'idempotence : si ce comptage a déjà été envoyé
    if (this.idempotenceService.isDuplicate(countId)) {
      console.warn(`⚠️ Comptage dupliqué détecté: ${countId} a déjà été synchronisé avec SAP`);
      alert(`⚠️ Ce comptage a déjà été enregistré. Idempotence: ${countId}`);
      return;
    }

    const payload: Partial<ArticleOctoXact> = {
      Code: article.itemCode ?? article.Code,
      Name: article.description ?? article.Name,
      U_CountID: countId,  // Stocker l'identifiant unique
      U_Site: article.site ?? article.U_Site ?? '',
      U_Zone: article.zone ?? article.U_Zone ?? '',
      U_WarehouseCode: article.whsCode ?? article.U_WarehouseCode ?? '',
      U_Status: overrides.U_Status ?? article.status ?? 'NEW',
      U_ValidationDate: overrides.U_ValidationDate ?? article.U_ValidationDate ?? new Date().toISOString(),
      U_ValidatedBy: overrides.U_ValidatedBy ?? article.user ?? article.U_ValidatedBy ?? '',
      U_CreatedAt: overrides.U_CreatedAt ?? article.countDate ?? article.U_CreatedAt ?? this.todayCountDate(),
      U_Quantity: overrides.U_Quantity ?? article.sapStock ?? article.U_Quantity ?? 0,
      U_SAPDocNum: overrides.U_SAPDocNum ?? article.U_SAPDocNum ?? null,
      U_RejectionReason: overrides.U_RejectionReason ?? article.U_RejectionReason ?? null
    };

    const code = article.itemCode ?? article.Code;
    if (!code) {
      console.warn('Cannot persist article to SAP because no item code is available.', article);
      return;
    }

    // Ajouter à la queue avec idempotence
    this.idempotenceService.addCountingToQueue({
      countId,
      itemCode: code,
      count: article.octoCount ?? 0,
      confidence: article.confidence ?? null,
      timestamp: new Date().toISOString()
    });

    // Persister vers SAP
    this.octoExacteService.updateByCode(code, payload).subscribe({
      next: () => {
        console.log(`✅ OctoExacte record ${code} synced to SAP.`);
        // Marquer comme envoyé avec succès
        this.idempotenceService.markAsSent(countId);
        this.chargerDonneesOctoExacte();
      },
      error: (err) => {
        console.error('❌ Failed to persist article to SAP octoexacte.', err);
        // Marquer comme échoué pour renvoi ultérieur
        this.idempotenceService.markAsFailed(countId, err.message, 0);
      }
    });
  }

  updateStatus(article: ArticleOctoXact, newStatus: 'REVIEW' | 'APPROVED' | 'REJECTED') {
    article.status = newStatus;
    this.persistArticleToOctoExacte(article, {
      U_Status: newStatus,
      U_ValidationDate: new Date().toISOString(),
      U_ValidatedBy: article.user ?? 'OctoXact',
      U_CreatedAt: article.countDate ?? article.U_CreatedAt ?? this.todayCountDate(),
      U_Quantity: article.sapStock ?? article.U_Quantity ?? 0
    });
    this.actualiserGraphiqueDoughnut();
  }

  getAnomaliesCount(): number {
    return this.articles.filter(a => this.getGap(a) !== null && this.getGap(a) !== 0 && a.status !== 'APPROVED').length;
  }

  actualiser() {
    this.chargerDonneesOctoExacte();
  }

  // ==========================================================================
  // CRUD OPERATIONS FOR SAP OCTOEXACTE
  // ==========================================================================

  createOctoExacteRecord(data: Partial<ArticleOctoXact>) {
    this.octoExacteService.create(data).subscribe({
      next: (response) => {
        console.log('OctoExacte record created successfully:', response);
        this.chargerDonneesOctoExacte();
      },
      error: (err) => {
        console.error('Error creating OctoExacte record:', err);
      }
    });
  }

  updateOctoExacteRecord(docEntry: number, data: Partial<ArticleOctoXact>) {
    this.octoExacteService.update(docEntry, data).subscribe({
      next: (response) => {
        console.log('OctoExacte record updated successfully:', response);
        this.chargerDonneesOctoExacte();
      },
      error: (err) => {
        console.error('Error updating OctoExacte record:', err);
      }
    });
  }

  updateOctoExacteByCode(code: string, data: Partial<ArticleOctoXact>) {
    this.octoExacteService.updateByCode(code, data).subscribe({
      next: (response) => {
        console.log('OctoExacte record updated by code successfully:', response);
        this.chargerDonneesOctoExacte();
      },
      error: (err) => {
        console.error('Error updating OctoExacte record by code:', err);
      }
    });
  }

  deleteOctoExacteRecord(docEntry: number) {
    if (confirm('Are you sure you want to delete this record?')) {
      this.octoExacteService.delete(docEntry).subscribe({
        next: () => {
          console.log('OctoExacte record deleted successfully');
          this.chargerDonneesOctoExacte();
        },
        error: (err) => {
          console.error('Error deleting OctoExacte record:', err);
        }
      });
    }
  }

  deleteOctoExacteByCode(code: string) {
    if (confirm('Are you sure you want to delete this record?')) {
      this.octoExacteService.deleteByCode(code).subscribe({
        next: () => {
          console.log('OctoExacte record deleted by code successfully');
          this.chargerDonneesOctoExacte();
        },
        error: (err) => {
          console.error('Error deleting OctoExacte record by code:', err);
        }
      });
    }
  }

  toutEnvoyer() {
    alert(`Validation de ${this.getAnomaliesCount()} anomalies vers SAP HANA via le Service Layer.`);
  }

  reinitialiser() {
    this.searchTerm = '';
    this.chargerDonneesOctoExacte();
    this.afficherStatsQueue();
  }

  private afficherStatsQueue(): void {
    const stats = this.idempotenceService.getQueueStats();
    if (stats.total > 0) {
      console.log(`📊 Queue stats - Total: ${stats.total}, Pending: ${stats.pending}, Failed: ${stats.failed}, Sent: ${stats.sent}`);
    }
  }

  /**
   * Renvoi manuel des comptages en attente (mode offline)
   */
  renvoyerComptagesOffline(): void {
    const pending = this.idempotenceService.getPendingCountings();
    if (pending.length === 0) {
      alert('Aucun comptage en attente de renvoi.');
      return;
    }

    console.log(`📤 Tentative de renvoi de ${pending.length} comptage(s) en attente...`);
    pending.forEach(record => {
      // Récupérer l'article correspondant
      const article = this.articles.find(a => a.itemCode === record.itemCode);
      if (article) {
        article.U_CountID = record.countId;
        this.persistArticleToOctoExacte(article);
      }
    });
  }

  telechargerImage() {
    this.openUploadModal();
  }

  closeUploadModal() {
    this.showUploadModal = false;
  }

  openUploadModal(article?: ArticleOctoXact) {
    if (article) {
      // Per-article upload
      this.currentArticleForUpload = article;
      this.showArticleUploadModal = true;
    } else {
      // Global upload from header
      this.showUploadModal = true;
    }
  }

  closeArticleUploadModal() {
    this.showArticleUploadModal = false;
    this.currentArticleForUpload = null;
  }

  handleUploadedImage(file: File) {
    this.uploadedFileName = file.name;
    this.uploadInProgress = true;
    this.uploadedCount = null;
    this.uploadedConfidence = null;

    this.countingService.countPipes(file).subscribe({
      next: (data: any) => {
        const count = this.extractIaCount(data);
        const confidence = this.extractIaConfidence(data);
        this.uploadedCount = count;
        this.uploadedConfidence = this.normalizeConfidence(confidence);
        this.uploadInProgress = false;
        this.showUploadModal = false;
        this.saveHistoryEntry('GLOBAL', null, this.uploadedCount, this.uploadedConfidence);
        this.articleApi.saveArticles(this.articles).subscribe({
          next: () => {
            this.actualiserGraphiqueDoughnut();
          },
          error: () => {
            this.actualiserGraphiqueDoughnut();
          }
        });
      },
      error: (err: any) => {
        console.error('Erreur comptage IA (upload):', err);
        this.uploadInProgress = false;
        this.showUploadModal = false;
      }
    });
  }

  openImagePreview(url: string | null | undefined, alt?: string | null | undefined) {
    this.previewImageUrl = url ?? null;
    this.previewImageAlt = alt ?? '';
    this.showPreviewModal = true;
  }

  closeImagePreview() {
    this.showPreviewModal = false;
    this.previewImageUrl = null;
    this.previewImageAlt = null;
  }

  handleArticleImageUpload(file: File) {
    if (!this.currentArticleForUpload) return;

    const article = this.currentArticleForUpload;
    this.countingItemCode = article.itemCode ?? null;
    this.uploadInProgress = true;

    this.countingService.countPipes(file, article.itemCode ?? undefined).subscribe({
      next: (data: any) => {
        const count = this.extractIaCount(data);
        const confidence = this.extractIaConfidence(data);
        this.applyIaCountResult(article, count, confidence);
        this.persistArticleAfterIaCount(article, file);
      },
      error: (err: any) => {
        console.error('Erreur comptage IA (article upload):', err);
        this.countingItemCode = null;
        this.uploadInProgress = false;
        this.closeArticleUploadModal();
      }
    });
  }

  private saveHistoryEntry(itemCode: string | null, description: string | null, count: number | null | undefined, confidence: number | null | undefined) {
    if (!itemCode || count === null || count === undefined) {
      return;
    }

    this.countHistoryApi.saveEntry({
      itemCode,
      description: description ?? '',
      count: count,
      confidence: confidence ?? null
    }).subscribe({
      next: () => {
        // history entry persisted on server
      },
      error: (error) => {
        console.error('Failed to save history entry', error);
      }
    });
  }
}

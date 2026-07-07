import { Injectable } from '@angular/core';

/**
 * Service de gestion de l'idempotence pour éviter les doublons de comptage
 * en cas de renvoi automatique (mode offline)
 */
export interface CountingRecord {
  countId: string;
  itemCode: string;
  count: number;
  confidence: number | null;
  timestamp: string;
  status: 'pending' | 'sent' | 'failed';
  retryCount: number;
  lastError?: string;
}

@Injectable({
  providedIn: 'root'
})
export class IdempotenceService {
  private readonly STORAGE_KEY = 'octoXact_counting_queue';
  private readonly SENT_KEY = 'octoXact_sent_counts';
  private queue: CountingRecord[] = [];

  constructor() {
    this.loadQueueFromStorage();
  }

  /**
   * Génère un identifiant unique pour un comptage (U_CountID)
   */
  generateCountId(itemCode: string): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 9);
    return `${itemCode}_${timestamp}_${random}`;
  }

  /**
   * Ajoute un comptage à la queue avec idempotence
   */
  addCountingToQueue(record: Omit<CountingRecord, 'status' | 'retryCount' | 'lastError'>): CountingRecord {
    const fullRecord: CountingRecord = {
      ...record,
      status: 'pending',
      retryCount: 0
    };

    // Vérifier si ce comptage a déjà été envoyé
    if (this.isDuplicate(fullRecord.countId)) {
      console.warn(`Doublon détecté: ${fullRecord.countId} a déjà été envoyé`);
      return fullRecord;
    }

    this.queue.push(fullRecord);
    this.saveQueueToStorage();
    console.log(`Comptage ${fullRecord.countId} ajouté à la queue (total: ${this.queue.length})`);
    return fullRecord;
  }

  /**
   * Marquer un comptage comme envoyé avec succès
   */
  markAsSent(countId: string): void {
    const record = this.queue.find(r => r.countId === countId);
    if (record) {
      record.status = 'sent';
      this.saveQueueToStorage();
      console.log(`Comptage ${countId} marqué comme envoyé`);
    }
    // Ajouter aux envois réussis
    this.addToSentList(countId);
  }

  /**
   * Marquer un comptage comme en erreur
   */
  markAsFailed(countId: string, error: string, retryCount: number): void {
    const record = this.queue.find(r => r.countId === countId);
    if (record) {
      record.status = 'failed';
      record.retryCount = retryCount;
      record.lastError = error;
      this.saveQueueToStorage();
      console.warn(`Comptage ${countId} marqué comme échoué: ${error}`);
    }
  }

  /**
   * Obtenir tous les comptages en attente de renvoi
   */
  getPendingCountings(): CountingRecord[] {
    return this.queue.filter(r => r.status === 'pending' || (r.status === 'failed' && r.retryCount < 3));
  }

  /**
   * Obtenir un comptage spécifique
   */
  getCountingRecord(countId: string): CountingRecord | undefined {
    return this.queue.find(r => r.countId === countId);
  }

  /**
   * Vérifier si un comptage est un doublon (déjà envoyé)
   */
  isDuplicate(countId: string): boolean {
    const sentList = this.getSentList();
    return sentList.includes(countId);
  }

  /**
   * Effacer la queue (après succès de synchro)
   */
  clearQueue(): void {
    this.queue = [];
    localStorage.removeItem(this.STORAGE_KEY);
    console.log('Queue vidée');
  }

  /**
   * Effacer un comptage spécifique de la queue
   */
  removeFromQueue(countId: string): void {
    this.queue = this.queue.filter(r => r.countId !== countId);
    this.saveQueueToStorage();
  }

  /**
   * Obtenir les statistiques de la queue
   */
  getQueueStats() {
    return {
      total: this.queue.length,
      pending: this.queue.filter(r => r.status === 'pending').length,
      failed: this.queue.filter(r => r.status === 'failed').length,
      sent: this.queue.filter(r => r.status === 'sent').length
    };
  }

  // ==================== Privé ====================

  private saveQueueToStorage(): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.queue));
    } catch (error) {
      console.error('Erreur lors de la sauvegarde de la queue:', error);
    }
  }

  private loadQueueFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        this.queue = JSON.parse(stored);
        console.log(`Queue chargée depuis localStorage: ${this.queue.length} comptages`);
      }
    } catch (error) {
      console.error('Erreur lors du chargement de la queue:', error);
      this.queue = [];
    }
  }

  private addToSentList(countId: string): void {
    try {
      const sentList = this.getSentList();
      if (!sentList.includes(countId)) {
        sentList.push(countId);
        localStorage.setItem(this.SENT_KEY, JSON.stringify(sentList));
      }
    } catch (error) {
      console.error('Erreur lors de l\'ajout à la liste des envois:', error);
    }
  }

  private getSentList(): string[] {
    try {
      const stored = localStorage.getItem(this.SENT_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Erreur lors de la lecture de la liste des envois:', error);
      return [];
    }
  }
}

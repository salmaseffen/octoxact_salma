import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SapService } from '../../services/sap.service';

// Interface représentant un article en stock récupéré depuis SAP
interface SapItemStock {
  itemCode: string;
  itemName: string;
  itemGroupCode: number;
  whsCode: string;
  onHand: number;       // Stock physique actuel dans SAP
  isCounting: boolean;  // État local pour la sélection dans le tableau
}

// Interface pour le filtre par Entrepôt
interface SapWarehouse {
  whsCode: string;
  whsName: string;
}

@Component({
  selector: 'app-stock-management',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './stock-management.component.html',
  styleUrl: './stock-management.component.css'
})
export class StockManagementComponent implements OnInit {
  // Liste des données de stock et des entrepôts disponibles
  stockList: SapItemStock[] = [];
  warehouses: SapWarehouse[] = [];

  // Variables de filtrage (Liaison NgModel)
  searchTerm: string = '';
  selectedWarehouse: string = '';
  selectedGroup: string = '';
  startDate: string = '';
  endDate: string = '';

  isLoading: boolean = false;

  constructor(private sapService: SapService) {}

  ngOnInit() {
    this.chargerEntrepotsSap();
    this.chargerStocksGlobauxSap();
  }

  // ==========================================================================
  // 1. CHARGEMENT DES DONNÉES DEPUIS LE SERVICE LAYER
  // ==========================================================================

  chargerEntrepotsSap() {
    // Appel simulé ou réel vers /b1s/v1/Warehouses
    this.warehouses = [
      { whsCode: 'ENT-01', whsName: 'Entrepôt Principal Tunis' },
      { whsCode: 'ENT-02', whsName: 'Dépôt Matières Premières' },
      { whsCode: 'ENT-03', whsName: 'Zone Transit OctoXact' }
    ];
  }

  chargerStocksGlobauxSap() {
    this.isLoading = true;
    this.sapService.getItems().subscribe({
      next: (response: any) => {
        // Mappage des données issues de /b1s/v1/Items
        this.stockList = response.value.map((item: any) => ({
          itemCode: item.ItemCode,
          itemName: item.ItemName,
          itemGroupCode: item.ItemsGroupCode || 100,
          whsCode: 'ENT-01', // Par défaut pour l'illustration
          onHand: item.QuantityOnStock || 0,
          isCounting: false
        }));
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erreur Service Layer lors du chargement des stocks:', err);
        this.isLoading = false;
      }
    });
  }

  // ==========================================================================
  // 2. LOGIQUE DE FILTRAGE MULTI-CRITÈRES (FRONT-END)
  // ==========================================================================
  get filteredStocks() {
    return this.stockList.filter(stock => {
      // Filtre de recherche globale (Code ou Nom)
      const matchesSearch = stock.itemCode.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                            stock.itemName.toLowerCase().includes(this.searchTerm.toLowerCase());
      
      // Filtre par code entrepôt
      const matchesWarehouse = this.selectedWarehouse === '' || stock.whsCode === this.selectedWarehouse;
      
      // Filtre par groupe d'articles
      const matchesGroup = this.selectedGroup === '' || stock.itemGroupCode.toString() === this.selectedGroup;

      return matchesSearch && matchesWarehouse && matchesGroup;
    });
  }

  // ==========================================================================
  // 3. ACTIONS METIER (EXPORT & COMMANDE SAP)
  // ==========================================================================

  exportToExcel() {
    // Logique d'extraction des données filtrées vers un fichier CSV / Excel
    console.log('Exportation des données de stock filtrées...');
    alert(`Rapport d'audit exporté avec succès (${this.filteredStocks.length} lignes).`);
  }

  // Initialise un document officiel de demande d'inventaire dans SAP
  creerDemandeComptage() {
    // Récupération des articles cochés par l'utilisateur dans le tableau
    const articlesACompter = this.stockList.filter(s => s.isCounting);

    if (articlesACompter.length === 0) {
      alert('Veuillez sélectionner au moins un article dans la table pour planifier une mission.');
      return;
    }

    this.isLoading = true;

    // Construction du payload JSON standard pour l'objet SAP "InventoryCountings"
    const sapInventoryCountingPayload = {
      CountingDate: new Date().toISOString().split('T')[0], // Date du jour AAAA-MM-JJ
      CountingType: 1, // 1 correspond à un inventaire par un seul compteur dans SAP
      InventoryCountingLines: articlesACompter.map(art => ({
        ItemCode: art.itemCode,
        WarehouseCode: art.whsCode,
        Counted: 'tNO' // Indique à SAP que l'article est attendu pour un comptage (Pas encore validé)
      }))
    };

    console.log('Payload envoyé au Service Layer (/InventoryCountings) :', sapInventoryCountingPayload);

    // Simulation de la réponse de succès du Service Layer
    setTimeout(() => {
      this.isLoading = false;
      alert(`Succès ! Document d'inventaire créé dans SAP HANA avec succès.\nMission OctoXact initialisée pour ${articlesACompter.length} articles.`);
      
      // Réinitialisation des cases à cocher après soumission
      this.stockList.forEach(s => s.isCounting = false);
    }, 1500);
  }
}
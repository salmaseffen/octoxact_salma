import { Routes } from '@angular/router';
import { CountingListComponent } from './components/counting-list/counting-list.component';
import { LoginComponent } from './components/login/login.component'; // Assure-toi de l'avoir créé
import { StockManagementComponent } from './components/stock-management/stock-management.component';
import { HistoriqueComponent } from './components/historique/historique.component';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'counting-list', component: CountingListComponent },
  { path: 'stock-management', component: StockManagementComponent }
  ,{ path: 'historique', component: HistoriqueComponent }
];
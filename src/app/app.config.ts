import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, HTTP_INTERCEPTORS, withInterceptorsFromDi } from '@angular/common/http';
import { LoggingInterceptor } from './services/logging-interceptor';

import { routes } from './app.routes';

// 1. Importation du moteur graphique ng2-charts pour le Dashboard d'OctoXact
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';

export const appConfig: ApplicationConfig = {
  providers: [
    // Optimisation des performances Angular
    provideZoneChangeDetection({ eventCoalescing: true }), 
    
    // Configuration des routes (Login -> CountingList)
    provideRouter(routes), 
    
    // Autorise l'application à communiquer avec SAP Service Layer
    provideHttpClient(withInterceptorsFromDi()),
    { provide: HTTP_INTERCEPTORS, useClass: LoggingInterceptor, multi: true },

    // 2. Activation globale de Chart.js pour dessiner les graphiques d'inventaire
    provideCharts(withDefaultRegisterables())
  ]
};

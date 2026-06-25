import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http'; 
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment'; 

@Injectable({
  providedIn: 'root',
})
export class SapService {

  // Utilise l'URL de l'environnement (qui doit être '/b1s/v1' pour le reverse proxy)
  private baseUrl = environment.serviceLayerUrl;

  constructor(private http: HttpClient) {}

  /**
   * Récupère les articles (Items) depuis SAP
   * Cette méthode est nécessaire pour le Livrable M4 (liste des comptages)
   */
  getItems(): Observable<any> {
    if (environment && environment.useStaticSap) {
      return this.http.get('assets/mock/sap-items.json');
    }

    const httpOptions = {
      withCredentials: true // Transmet les cookies de session du Web Client
    };
    // On récupère ItemCode, ItemName et le stock théorique pour OctoXact
    return this.http.get(`${this.baseUrl}/Items?$select=ItemCode,ItemName,QuantityOnStock`, httpOptions);
  }

  /**
   * Authentification SAP Service Layer
   * Note : Avec le reverse proxy, l'authentification est souvent héritée du Web Client
   */
  login(data: any): Observable<any> {
    const httpOptions = {
      headers: new HttpHeaders({
        'Content-Type': 'application/json'
      }),
      withCredentials: true 
    };
    return this.http.post(`${this.baseUrl}/Login`, data, httpOptions);
  }
}
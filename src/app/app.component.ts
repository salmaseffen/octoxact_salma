import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
// Ajout de RouterLink et RouterLinkActive aux côtés de RouterOutlet
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router'; 

@Component({
  selector: 'app-root',
  standalone: true,
  // Injection des trois modules indispensables pour faire fonctionner la structure et les clics de ta Sidebar globale
  imports: [
    CommonModule, 
    RouterOutlet, 
    // RouterLink, 
    // RouterLinkActive
  ], 
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  title = 'octoxact_salma';

  // Ta fonction de test reste parfaitement fonctionnelle ici
  testerConnexionSAP() {
    console.log("Bouton cliqué !");
    fetch("/b1s/v2/CompanyService_GetCompanyInfo")
      .then(res => res.json())
      .then(data => {
        alert("Connecté à : " + data.CompanyName);
      })
      .catch(err => {
        console.log("Erreur normale hors SAP (Localhost) :", err);
      });
  }
}
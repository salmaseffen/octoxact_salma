import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SapService } from '../../services/sap.service';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  loginData = {
    CompanyDB: 'TEST_BMT', 
    UserName: 'manager',
    Password: 'S@PB1Admin'
  };

  constructor(private sapService: SapService, private router: Router) {}

  onLogin() {
    console.log('Tentative de connexion SAP...');

    this.sapService.login(this.loginData).subscribe({
      next: (response: any) => {
        if (response.SessionId) {
          // Stockage immédiat
          localStorage.setItem('SessionId', response.SessionId);
          console.log('Login réussi, redirection...');
          
          // Navigation vers factures
          this.router.navigate(['/counting-list']);
        }
      },
      error: (err: any) => {
        console.error('Erreur login:', err);
        const msg = err.error?.error?.message?.value || 'Erreur de connexion SAP.';
        alert(msg);
      }
    });
  }
}
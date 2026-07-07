import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CountingListComponent } from './counting-list.component';

describe('CountingListComponent', () => {
  let component: CountingListComponent;
  let fixture: ComponentFixture<CountingListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CountingListComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CountingListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should map a real SAP octoexacte payload into the table fields', () => {
    const payload = {
      Code: 'I00001',
      Name: 'Article Test',
      U_Site: 'Tunis',
      U_Zone: 'A',
      U_WarehouseCode: '1',
      U_Status: 'REVIEW',
      U_Quantity: 50,
      U_CreatedAt: '2026-06-25T00:00:00Z',
      U_ValidatedBy: 'Salma Seffen'
    };

    const mapped = component.mapOctoExacteItem(payload);

    expect(mapped.itemCode).toBe('I00001');
    expect(mapped.description).toBe('Article Test');
    expect(mapped.site).toBe('Tunis');
    expect(mapped.zone).toBe('A');
    expect(mapped.whsCode).toBe('1');
    expect(mapped.sapStock).toBe(50);
    expect(mapped.countDate).toBe('2026-06-25T00:00:00Z');
    expect(mapped.user).toBe('Salma Seffen');
    expect(mapped.status).toBe('REVIEW');
  });
});

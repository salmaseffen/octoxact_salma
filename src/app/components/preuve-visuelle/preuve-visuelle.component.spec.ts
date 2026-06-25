import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PreuveVisuelleComponent } from './preuve-visuelle.component';

describe('PreuveVisuelleComponent', () => {
  let component: PreuveVisuelleComponent;
  let fixture: ComponentFixture<PreuveVisuelleComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PreuveVisuelleComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PreuveVisuelleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

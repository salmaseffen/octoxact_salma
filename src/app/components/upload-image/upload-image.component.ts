import { Component, EventEmitter, Input, Output, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-upload-image',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './upload-image.component.html',
  styleUrls: ['./upload-image.component.css']
})
export class UploadImageComponent {
  @Input() visible = false;
  @Input() acceptedFormats = 'image/*';
  @Input() imageUrl: string | null = null;
  @Input() readonly = false;
  @Output() close = new EventEmitter<void>();
  @Output() fileSelected = new EventEmitter<File>();

  previewUrl: string | null = null;
  selectedFile: File | null = null;

  ngOnChanges(changes: SimpleChanges) {
    if (changes['imageUrl'] && this.imageUrl) {
      this.previewUrl = this.imageUrl;
    }
    if (changes['visible'] && !this.visible) {
      this.reset();
    }
  }

  onFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.selectedFile = file;
    if (!file) {
      this.previewUrl = null;
      return;
    }
    this.previewUrl = URL.createObjectURL(file);
  }

  submit() {
    if (!this.selectedFile) {
      return;
    }
    this.fileSelected.emit(this.selectedFile);
    this.reset();
  }

  dismiss() {
    this.close.emit();
    this.reset();
  }

  private reset() {
    this.selectedFile = null;
    this.previewUrl = null;
  }
}

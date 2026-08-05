import { Pipe, PipeTransform, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/**
 * Renders the tiny subset of Markdown the content uses: `**bold**` and
 * `` `code` ``.
 *
 * A full Markdown parser would be a dependency and an attack surface for
 * roughly no benefit — the content is authored in-repo and only ever needs
 * these two. The input is HTML-escaped first, so even if a future API supplies
 * the text, nothing can inject markup.
 */
@Pipe({ name: 'richText' })
export class RichTextPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);

  transform(value: string | null | undefined): SafeHtml {
    if (!value) {
      return '';
    }

    const escaped = value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    const formatted = escaped
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    return this.sanitizer.bypassSecurityTrustHtml(formatted);
  }
}

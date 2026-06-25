import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    try {
      console.log('HTTP Request ->', {
        url: req.urlWithParams,
        method: req.method,
        headers: req.headers.keys().reduce((acc: any, k) => (acc[k] = req.headers.get(k), acc), {}),
        body: req.body
      });
    } catch (e) {
      console.log('HTTP Request (failed to serialize headers)', req.urlWithParams);
    }

    const start = Date.now();
    return next.handle(req).pipe(
      tap({
        next: (event) => {
          if (event instanceof HttpResponse) {
            console.log('SAP Response <-', {
              url: req.urlWithParams,
              status: event.status,
              statusText: event.statusText,
              headers: event.headers.keys().reduce((acc: any, k) => (acc[k] = event.headers.get(k), acc), {}),
              body: event.body
            });
          }
        },
        error: (err) => {
          console.error('SAP Error <-', {
            url: req.urlWithParams,
            status: err.status,
            statusText: err.statusText,
            message: err.message,
            error: err.error
          });
        },
        complete: () => {
          console.log(`HTTP Completed ${req.method} ${req.urlWithParams} in ${Date.now() - start}ms`);
        }
      })
    );
  }
}

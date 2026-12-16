import { randomUUID } from 'node:crypto';

// @lat: [[operator-dashboard#Operator dashboard#Protocol and errors#Request parsing and ids]]
const requestIds = new WeakMap<Request, string>();

export function newRequestId(): string {
  return `req_${randomUUID()}`;
}

export function ensureRequestId(request: Request): string {
  const existing = requestIds.get(request);
  if (existing !== undefined) return existing;
  const created = newRequestId();
  requestIds.set(request, created);
  return created;
}

export function requestIdFor(request: Request): string {
  return requestIds.get(request) ?? newRequestId();
}

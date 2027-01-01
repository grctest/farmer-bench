# Stage 2 — Protocol and errors

## Documented contract

`lat.md/operator-dashboard.md#Protocol and errors` says `protocol.ts` is the single source of HTTP/SSE payload shapes, every envelope carries `kind` and `schemaVersion: 1`, errors carry a `requestId` and a closed code union, TypeBox schemas validate bodies including the closed job-request union and the twelve-call turn submission, `ApiError` maps each code to status, and `toApiError` maps validation/parse errors to bounded `BAD_REQUEST` details without stack traces.

## What works

- `src/_elysia/app/src/protocol.ts` defines closed schemas (`JobRequestSchema` closed union, `TurnSubmissionSchema` `maxItems: 12`, `CreateSessionRequestSchema`, `AdvanceRequestSchema`, `PreviewRequestSchema`, `ProviderKeySetSchema`, `SessionSpanSchema` from `SESSION_SPAN_DAYS`) with `additionalProperties: false` on bodies.
- `src/_elysia/app/src/request.ts#jsonBodyTransform` enforces `application/json`, declared size and typebox validation (bounded 10 field errors).
- `src/_elysia/app/src/errors.ts#ApiError` maps all 16 codes to HTTP statuses; `toApiError` maps Elysia `ValidationError`/`ParseError` to `BAD_REQUEST`, `ENOENT` to `NOT_FOUND`, busy/reset/catalog errors as documented, and unknown throws to `INTERNAL` (safe envelope, no stack).
- `src/_elysia/app/src/ids.ts#ensureRequestId` is attached in `onRequest`.
- Probe through real `createServerApp`: unauthenticated `GET /api/config` returned `401`, body `{kind:"api_error", code:"UNAUTHORIZED", requestId:"req_…"}`; malformed run ref returned `400 BAD_REQUEST`; missing run returned `404 NOT_FOUND`; unknown model provider returned `400 BAD_REQUEST`.

## Broken or missing

- No functional defect found in this stage. The only caveat is route-level validation is not exercised by a committed `createServerApp` test (see stage 1 / stage 10).

## Fix

- Cover `toApiError`'s `ValidationError` → bounded `fields` mapping with a route-level test, since `jsonBodyTransform` throws `ApiError` before Elysia validation in the normal path.

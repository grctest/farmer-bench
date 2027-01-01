# Stage 3 — API client and queries

## Documented contract

`lat.md/web-client.md#API client and state` says `api` wraps fetch, unwraps the envelope, maps errors to `ApiClientError`, sends same-origin credentials, and never stores an operator token; `queries.ts` holds nanoquery fetch stores keyed by filter atoms with keyed invalidations; request wire types are generated from the server OpenAPI document.

## What works

- `src/_astro/src/api/client.ts#api` is the single fetch wrapper: it prefixes `/api`, sets `Content-Type: application/json` on bodies, sends `credentials: 'same-origin'`, awaits the operator session, parses the JSON envelope, throws `ApiClientError` for `api_error` envelopes and non-JSON/HTTP failures, and returns only `envelope.data`.
- `ApiClientError` carries `code`, `status`, `requestId`, `message` and optional `details`, so callers can surface the real server error code.
- `src/_astro/src/api/types.ts` imports wire types from `api/generated/types.gen.ts` and re-exports view types from the server protocol.
- `api.getLensEvidence` and the full typed surface (runs, seasons, jobs, sessions, compare, config) are present.
- Probe: `operator-session.test.ts` and `route-query.test.ts` pass; the API client smoke exercised `GET /api/config`, `/api/runs`, `/api/jobs`, `/api/reference/lenses` through the same envelope shapes.

## Broken or missing

- No defect found in the client wrapper itself. The server’s `/api/compare` header currently includes `seed`, so `api.compareRuns` receives seeds even though the doc says it should not (tracked in the operator audit as M1).

## Fix

- Update the generated/typed `CompareView` when the server removes `seed` from `CompareRunHeader`.

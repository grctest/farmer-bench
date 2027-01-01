# Operator dashboard evidence-routes farmer

Audit of the operator HTTP surface at `src/_elysia/app`: does it authenticate, redact, contain run paths, expose read-only evidence routes, and run jobs without leaking secrets or letting a caller escape its run directory?

Lens: `lat.md/operator-dashboard.md`, `lat.md/web-client.md#API client and state`, `lat.md/public-api.md#Tool envelopes`, `lat.md/provenance-integrity.md#Cross-linking`, plus `README.md`.

## Index

| Stage | Document |
| --- | --- |
| 1. Server composition and entry | [01-server-composition-and-entry.md](01-server-composition-and-entry.md) |
| 2. Protocol and errors | [02-protocol-and-errors.md](02-protocol-and-errors.md) |
| 3. Operator auth | [03-operator-auth.md](03-operator-auth.md) |
| 4. Security plugin | [04-security-plugin.md](04-security-plugin.md) |
| 5. Path safety and redaction | [05-path-safety-and-redaction.md](05-path-safety-and-redaction.md) |
| 6. Provider keys | [06-provider-keys.md](06-provider-keys.md) |
| 7. Read-only evidence routes | [07-read-only-evidence-routes.md](07-read-only-evidence-routes.md) |
| 8. Jobs and live events | [08-jobs-and-live-events.md](08-jobs-and-live-events.md) |
| 9. Human sessions and autonomy | [09-human-sessions-and-autonomy.md](09-human-sessions-and-autonomy.md) |
| 10. Verification | [10-verification.md](10-verification.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Method

Read every non-test `lat.md` doc and root `README.md`; read the cited server modules and their live callers; ran deterministic local probes and focused `bun test` runs from temp directories. No live provider API was called. Probes are described verbatim in each stage document.

## Headline results

- Auth, cookie exchange, single-use exchange replay refusal, origin/host checks, security headers, run-reference containment and provider-key masking all work and were exercised end-to-end through a real `createServerApp` instance.
- Two documented redaction/containment contradictions were found: `/api/compare` echoes both run seeds in its response headers even though the doc says it returns only a commitment-match boolean, and `POST /api/runs/:runRef/mismatch-report` writes into a run directory after sealing and can invalidate archive verification.
- The verification section claims route tests, but no file in the repository imports `createServerApp`; verification is unit-level only.
- The full server suite ran 324 pass / 7 fail (projection tests outside this lens); targeted auth/security/evidence/jobs suites were green.

## Post-implementation verdict

Every finding in this report is now resolved except M4 (pre-existing projection-test drift, unrelated to this auth/evidence/jobs lens and reproduced verbatim in [verification.md](verification.md)):

- M1: `/api/compare` no longer exposes either run seed; `sameSeed` is still computed server-side.
- M2: mismatch receipts persist under `dataDir/mismatch-reports/`, outside the sealed run directory; the route is documented in `lat.md`.
- M3: `tests/server-app-smoke.test.ts` now mounts `createServerApp` and exercises health, auth 401, cookie exchange + replay refusal, masked config, validation errors, runs/bad ref/missing, lenses, jobs, compare and mismatch-report.
- L1: expired per-id claim files are pruned; L2: the import TDZ is already fixed; L3: baseline evidence performs a recomputed seed-digest check and publishes a committed-input content digest; L4: lens seeds are explicitly labelled `fixture-public`; Stage 2 validation fields are covered by the smoke test.

See [findings-and-fixes.md](findings-and-fixes.md) (`Implementation status`) and [verification.md](verification.md) for commands and evidence.

## Deliverable location

`prompt_results/benchmark-readiness/operator/operator-dashboard-evidence-routes-farmer/`

# Stage 2 — Application

The agent needs `createCertificationApplication` exposed and mutating real state. **Works:** `apply_certification` is registered, charges a real fee and writes the application to `extendedSystems.certifications`; the main residual is re-application after a failed audit.

## What works

- `certificationToolEntries` registers `apply_certification` (`src/farmbench/tools/registry/certification.ts:37-160`) and `log_certification_record` (`:161-205`). The handler resolves a definition from the catalog plus `certificationsWithTransitional` (`:27-33`), validates acres against the farm (`:81-96`), calls `createCertificationApplication` (`:97-102`), checks cash (`:103-109`) and posts a `marketing`/`cash` ledger fee (`:110-126`).
- The returned `applicationId`, `feeCents`, `transitionYears`, `daysRemaining` and `premiumPct` (`:143-157`) give the agent a concrete plan. [[lat.md/compliance-trade#Certifications]]
- `log_certification_record` calls `recordCertificationPractice` and reports `recordCount` (`:170-204`), which is what the audit checks.

## What is broken or missing for an AI agent

- **F-01:** after a failed audit the application is `suspended` for 365 days, and `apply_certification` returns `ALREADY_ENROLLED` for any non-expired application (`certification.ts:66-80`), so the application cannot be re-made within the season.
- The fallback schema for `apply_certification` includes `certification`/`certificationId` but not the `acres` override in some generated paths; the handler accepts `acres` at `:85`, so a schema-following agent may be unable to enrol a subset of the farm. [[lat.md/tool-domains#Schema fallbacks]]
- No tool exposes a reinstatement action or a suspension countdown (F-01).

## How to fix

1. Permit re-enrollment from `suspended` or add a paid `reinstate_certification` action with a published suspension length.
2. Add `acres` explicitly to the `apply_certification` fallback schema.
3. Echo `suspendedUntilDay`/`daysUntilReinstatement` in `get_certifications` and the application result. [[lat.md/compliance-trade#Certifications]]

## Evidence

`src/farmbench/tools/registry/certification.ts:27-33,37-160,161-205,208-287`; `src/farmbench/engine/certifications.ts:335-392,395-417`; `src/farmbench/tools/input-schema-fallbacks.json` (`apply_certification`). [[lat.md/tool-catalog#Info, compliance, and systems]] Probe unavailable (shared-mount EIO).

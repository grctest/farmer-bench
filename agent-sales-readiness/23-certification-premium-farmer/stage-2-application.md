# Stage 2 — Application

The agent must be able to enroll from the public tool surface, pay the real fee, and reach a certified status inside one 365-day season. `apply_certification` does all of this: it mutates `extendedSystems.certifications`, debits cash through the ledger, and the catalog's `organic_transitional` profile has a zero-year transition, so certification is immediate rather than a three-year wait.

## What works

- `apply_certification` is registered once (`src/farmbench/tools/registry/certification.ts:37-160`; assembled at `src/farmbench/tools/registry.ts:146`) with `phase:'M/A/E'`, accepts `certification`/`acres` (schema `src/farmbench/tools/input-schema-fallbacks.json`, `tools.apply_certification`), resolves the definition through `definitionsFrom` (`:27-33`), validates acres against total farm acres (`:81-96`), and returns `UNKNOWN_CERTIFICATION` / `ALREADY_ENROLLED` / `INSUFFICIENT_FUNDS` as appropriate.
- It calls `createCertificationApplication` (`src/farmbench/engine/certifications.ts:327-363`), which computes `feeCents = fee_cents_per_acre × acres`, rejects non-positive/non-finite acres and unsafe cents, and stamps `status:'certified'` plus `certifiedAt:clock` when `transition_years === 0`.
- The fee is a real mutation: `postLedgerEntry` debits `marketing` and credits `cash`, and `finance.cashCents` is replaced by `accountBalanceCents(ledger,'cash')` (`src/farmbench/tools/registry/certification.ts:103-142`). The result echoes `applicationId`, `feeCents`, `premiumPct`, `daysRemaining`.
- `organic_transitional` is a catalog definition (`src/farmbench/catalog/data/certifications/certifications.json:17-29`) with `transition_years:0`, `premium_pct:9`, `fee_cents_per_acre:1500`, `annual_record_requirement:2`, so `certificationDaysRemaining` returns 0 and the sale path can see an active certificate on day 1. An integration test asserts the tool call returns `OK` for this profile (`tests/unit/agent-readiness-v2-crossfile.test.ts:290-302`). [[lat.md/compliance-trade#Certifications]]

## What is broken or missing for an AI agent

- **Suspension makes re-application impossible.** `apply_certification` treats any non-expired application with the same `certificationId` as `ALREADY_ENROLLED` (`src/farmbench/tools/registry/certification.ts:66-80`); `suspendCertification` sets `status:'suspended'` for 365 days by default (`src/farmbench/engine/certifications.ts:387-409`) and `createCertificationApplication` never sets `expiresAt`. A failed audit therefore locks the agent out of the program for the rest of the run rather than offering a reinstatement path.
- **Nothing tells the agent which program is affordable or relevant before it acts.** `availablePrograms` is only available from `get_certifications` (stage 1), and `buildObservation` has no certification view, so the fee/premium trade-off must be discovered by a separate read.
- `certificationUnreachableThisRun` (`src/farmbench/engine/certifications.ts:117-123`) is only surfaced inside `get_certifications` (`:258-261`); the ordinary `organic` program's 3-year transition is correctly flagged unreachable, but nothing blocks an agent from paying its 3,000 cents/acre fee anyway — the fee is spent with no in-run premium. [[lat.md/validity#Calibration and performance]]
- No `dry_run` support: `apply_certification` is in the `certification` domain, which is absent from `DRY_RUN_DOMAINS` (`src/farmbench/tools/registry.ts:191-202`), so an agent cannot preview the fee before committing. [[lat.md/tool-domains#Dry run]]

## How to fix

- Allow re-application when the existing application is `suspended` (treat it as expired for enrollment purposes) in `src/farmbench/tools/registry/certification.ts:66-80`, or add an explicit `reinstate_certification` tool that clears the suspension on payment of a fee; keep `ALREADY_ENROLLED` only for `certified`/`applying`.
- Reject or clearly warn on `apply_certification` when `certificationUnreachableThisRun(definition, clock)` is true (`certifications.ts:117-123`) so the agent does not pay an in-run-useless fee.
- Surface `availablePrograms` (fee, premium, transition, reachability, required records) in `buildObservation` alongside the proposed `certifications` slice, with `enablingTool:'apply_certification'`.

## Evidence

Source-verified: `src/farmbench/tools/registry/certification.ts:27-160`; `src/farmbench/engine/certifications.ts:117-123,327-363,387-409`; `src/farmbench/catalog/data/certifications/certifications.json:5-29`; `src/farmbench/tools/registry.ts:146`; `tests/unit/agent-readiness-v2-crossfile.test.ts:290-302`. Fixed-seed probe unavailable (canonical JSON `TypeError`, see folder README).

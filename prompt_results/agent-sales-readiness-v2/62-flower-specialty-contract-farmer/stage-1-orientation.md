# Stage 1 — Orientation

Intent: programme terms, filed documents, identity/variety requirements, delivery slots and settlement status must be visible before a delivery (`lat.md/marketing-channels#Specialty contracts`, `lat.md/compliance-trade#Specialty contracts and identity preservation`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable; each attempt aborted before dispatch with injected `error: EIO reading ".../cli/commands/<module>.ts"`. Source-verified only.

**Source symbols inspected:** `buildObservation` (`engine/observe.ts:2280`; callers `tools/registry/observe.ts:310`, `runner/play.ts:67`), `SPECIALTY_PROGRAMME_TERMS` read (`tools/registry/observability.ts:1612`), `specialtyProgrammeTerms` (`markets-specialty.ts:824,1047`), `specialtyMarketToolEntries` (`markets-specialty.ts:396`; registered at `tools/registry.ts:77,163`).

- `get_specialty_market_status` (read tool in `markets-specialty.ts`) exposes `programmes: SPECIALTY_PROGRAMME_TERMS.map(...)` (`:814`), including the florist row's documents, obligations, traps, premium and shortfall rate.
- The sample tool preflights persisted identity (`markets-specialty.ts:702-703`: `deriveIdentityRecord` then `specialtyIdentityGates`) before a claim is possible, so an agent sees gate outcomes and an enabling tool before settlement.
- `engine/observe.ts:504,595` folds `landEnterpriseStatusView` into observations; specialty programme terms are surfaced by `tools/registry/observability.ts:1612`. Observation is advisory; only the dispatch tools move cash.

**Verdict:** `works` for disclosure; `advisory-only` observation does not itself settle.

**Findings:** F-05 (no runtime proof).

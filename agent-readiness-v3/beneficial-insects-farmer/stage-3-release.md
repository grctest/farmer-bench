# Stage 3 — Release

Are the purchase postings, capped field records, and timing inside the effective window exposed and functional?

## Intended behavior

`lat.md/finance.md#Ledger` requires every money movement to be a balanced posting; `lat.md/precision-agronomy.md#Beneficial insects` says `releaseBeneficials` posts the purchase and stores a capped release record on the field. `lat.md/tool-domains.md#Work-order tools` and `lat.md/tool-catalog.md#Field and animals` define the tool surface. The agent expects a paid, bounded, dated record that becomes active on the release day and expires after `persistenceDays`.

## What works now

- `release_beneficials` is registered (`src/farmbench/tools/registry/field-work.ts:1187`, `domain: field_work`, `phase: 'M/A/E'`) and present in the seed-1 `listTools()` output. The fallback schema exposes `beneficialId` / `fieldId` (`src/farmbench/tools/input-schema-fallbacks.json`, `TOOL_ARG_KEYS_BY_NAME`).
- Seed-1 probe on bare field `F-001`: `release_beneficials lady_beetle` returned `OK`, `costCents 72000` (= 40 ac × 1800 c/ac), cash fell by exactly 72,000 cents, `field.beneficials` gained `{id: 'BEN-0-1-1', beneficialId, releasedYearIndex: 0, releasedDay: 1, untilDay: 31}`, and the ledger accepted the debit `crop_protection` / credit `cash` posting from `src/farmbench/engine/beneficials.ts:100`. All four profiles priced correctly in the cap probe (72,000 / 88,000 / 104,000 / 80,000 cents).
- The cap is enforced twice: `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` is checked in `releaseBeneficials` (`src/farmbench/engine/beneficials.ts:83`) and in state invariants (`src/farmbench/engine/state/invariants-extra.ts:300`). Probe: the seventh buy returned `RECORD_CAP_EXCEEDED` and left the count at six.
- Timing is enforced in the factor: `beneficialFieldFactor` requires `releasedYearIndex === clock.yearIndex && clock.day >= releasedDay && clock.day <= untilDay` (`src/farmbench/engine/beneficials.ts:138`). Year carryover is blocked and `untilDay` is clamped to 365.
- Greenhouse under-cover releases route through the same paid `releaseBeneficials` plus a free counter increment (`releaseGreenhouseBeneficials`, `src/farmbench/engine/greenhouse-climate.ts:202`) from the `manage_greenhouse action='beneficials'` branch (`src/farmbench/tools/registry/greenhouse.ts:90`).

## What is broken or missing now

- **Expired records are never pruned.** The array only grows until the cap; there is no nightly purge. Probe: after the 6th release the field is permanently locked out. The spray-clearing path in `applySprayWorkOrder` (`src/farmbench/engine/crop-operations.ts:627`) removes only still-active same-year releases and deliberately **keeps** those whose `untilDay < spray day`, so spraying does not reclaim expired slots either. A season needing a seventh release on one field dead-ends. (BIF-05)
- **The effective window is not reported to the agent.** The result carries `costCents` and `suppression` but not `untilDay`, `releasedDay`, or remaining days (Stage 2). Timing a second release before lapse is guesswork. (BIF-02)
- **Under-cover releases are unreachable on the canonical opening.** `buildProtectedStructure` charges `acres × capitalCentsPerAcre` and refuses when cash is short (`src/farmbench/engine/protected-cultivation.ts:130`); the cheapest profile is `cold_frame` at 600,000 c/ac, i.e. 24,000,000 cents on 40-acre `F-001`, against 10,000,000 opening cents. `manage_greenhouse action='enable'` consequently returned `PREREQUISITE` in the seed-1 probe. (BIF-06)
- **`manage_greenhouse` schema omits the species argument.** Its fallback keys are `action, fieldId, field_id, mode, setpointC` (`src/farmbench/tools/input-schema-fallbacks.json`); the handler reads `beneficialId` / `beneficial` (`src/farmbench/tools/registry/greenhouse.ts:92`) but a native caller cannot express them, so under-cover releases silently default to `lady_beetle`. (BIF-07)

## Exact fixes

1. Prune on the night tick: in the release-domain night pass (or a new small helper called from `runNightDomainPasses`, `src/farmbench/engine/labor-system.ts:535`), drop records where `releasedYearIndex < clock.yearIndex || clock.day > untilDay`; keep at most the six most recent and let `MAX_BENEFICIAL_RELEASES_PER_FIELD` count active records only. Add the same predicate to the invariant at `src/farmbench/engine/state/invariants-extra.ts:300` if the stored-shape contract changes.
2. Return `releasedDay`, `untilDay`, `persistenceDays`, and `daysRemaining` in the `release_beneficials` result (`src/farmbench/tools/registry/field-work.ts:1218`) and in the new field-status view.
3. Add `beneficialId` and `beneficial` to the `manage_greenhouse` entry in `src/farmbench/tools/input-schema-fallbacks.json` (or to a hand-written schema) so native callers can choose the species under cover.
4. For reachability of the under-cover branch, either add a low-cost starter protected structure to the standard opening scenario (`src/farmbench/engine/state/opening-scenarios.ts`), expose a grant/loan prerequisite through `release_beneficials`, or document the capital gate explicitly in the opportunity text at `src/farmbench/engine/profit-opportunities.ts:77`.

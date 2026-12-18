# Stage 2 - Release action and cost

Scope: the `release_beneficials` tool, its schema, the per-acre charge, the input-lot decrement, the six-release cap and the no-posting guarantee on rejection.

Scenario: `beneficial-02-lacewing`, ruleset `realism_v1`, F-001 40 acres soybean, release day 140. Expected charge: 40 × 2,200 = 88,000¢. Not run.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | one `release_beneficials` entry, domain `field_work`, phase `M/A/E`, no placeholder | source-verified | Pass |
| Schema admits the handler surface | generated schema includes `field_id`, `beneficial_id`, `lot_id`, `inventoryLotId` and `action`; required alternatives `fieldId/field_id` and `beneficialId/beneficial_id`; `dry_run` is accepted at dispatch (`field_work` is in `DRY_RUN_DOMAINS`) even though the required-args property rebuild can omit it from the provider table | source-verified (static derivation) | Pass with BEN-W9/W10 caveats |
| Reachable | no state predicate; handler needs a field with a compatible planted stand | source-verified | Pass |
| Executed | `releaseBeneficials` charges `max(1, round(acres × 2200))`, records a dated 35-day release | source-verified | Pass |
| Effective | the record feeds the live settlement seam (stage 3) | source-verified | Pass |
| Observable | result returns `costCents`, `priceBasis: 'per_acre'`, `acres`, `releaseId`, `lotId`, `provenanceId`, `suppression` | source-verified | Pass |
| Settled | ledger posts `crop_protection` debit / `cash` credit once; a matching lot is decremented | source-verified | Partial (BEN-W5) |
| Non-destructive rejection | every refusal returns before `postLedgerEntry`/`consumeBeneficialLot`; dispatcher witnesses the unchanged state hash | source-verified | Pass |

## Trace

| Field | Reading |
|---|---|
| Tool / schema | `release_beneficials` in `src/farmbench/tools/registry/field-work.ts` (order 24.6). No hand-written schema, so `fallbackInputSchema` + `withRequiredArgs` build a closed schema (`additionalProperties: false`). `REQUIRED_TOOL_ARGS.release_beneficials` = `[['fieldId','field_id'], ['beneficialId','beneficial_id']]`. The provider view canonicalises alias pairs (snake_case wins), so `field_id`, `beneficial_id`, `lot_id` and `inventoryLotId` are published. `dry_run` is accepted at dispatch because `field_work` is in `DRY_RUN_DOMAINS`, but the required-args property rebuild can drop it from the provider table. |
| Registration / availability | `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`), unique by construction; `providerVisibleTools`; `availableToolsForState` (no predicate, no prerequisite); `isToolAvailableInPhase` for M/A/E; Night is non-interactive for mutations (`invokeToolCore`). |
| Handler | `release_beneficials.invoke` (`field-work.ts`): validates `beneficialId`; same-day duplicate check via `beneficialReleasedToday` -> `PRECONDITION_FAILED` with `code: 'DUPLICATE_RELEASE'`; forwards `{ lotId }` only when non-empty; returns `OK` data or `{ state, code, data }` on engine refusal. |
| Engine mutation | `src/farmbench/engine/beneficials.ts#releaseBeneficials`: unknown field -> `UNKNOWN_FIELD`; unknown product -> `UNKNOWN_PRODUCT`; no stand -> `NO_ACTIVE_CROP`; crop gate -> `INCOMPATIBLE_BENEFICIAL`; active cap -> `RECORD_CAP_EXCEEDED`; named-but-missing or empty lot -> `INSUFFICIENT_INVENTORY`; cash -> `INSUFFICIENT_FUNDS`; then posts the ledger, consumes the lot and appends the release. |
| Scheduler / Night caller | no scheduler entry; the record is consumed by the agronomy system every tick (stage 3). |
| Persisted state / invariants | `BeneficialRelease { id, beneficialId, releasedYearIndex, releasedDay, untilDay }` on `FieldState.beneficials`; `assertCropAnimalCareState` enforces the active cap, cross-field unique ids, known beneficial ids and `releasedDay <= untilDay <= 365`; `assertHistoryAndGradedLots` requires beneficial lot quantity non-negative. |
| Observation | `scout_field` publishes `beneficialReleases: activeBeneficialReleaseView(field, clock)`; the standard observation publishes the catalogue and the per-field projection (stage 6). |
| Ledger / NAV settlement | `postLedgerEntry` with memo `Beneficial release: Green lacewings`: debit `crop_protection` 88,000¢, credit `cash` 88,000¢; `finance.cashCents` is re-read from the ledger. NAV inventory is `sum(lot.valueCents)` in `collectRawSums`, so an un-decremented lot value stays in NAV. |
| Exact source symbols | `releaseBeneficials`, `consumeBeneficialLot`, `beneficialInputProductId`, `beneficialReleasedToday`, `postLedgerEntry`, `accountBalanceCents`, `uniqueBeneficialReleaseId`, `REQUIRED_TOOL_ARGS`, `fallbackInputSchema`, `withRequiredArgs`, `canonicalizeProviderSchema` |
| Evidence class | source-verified; no runtime probe |

## Cost arithmetic

- 40-acre field: `Math.max(1, Math.round(40 × 2200))` = 88,000¢ = $880 per release.
- Six active releases: 528,000¢ = $5,280 per field per window.
- Input lot `beneficial:lacewing` in `bee_supply.json`: 2,200¢ per **each**. One release decrements exactly one unit (`consumeBeneficialLot`) regardless of acreage, and the per-acre cash charge is still posted.

## Findings

- **BEN-W4 (Low)** - per-acre band vs per-each lot. Fix: one published basis (see `findings-and-fixes.md`).
- **BEN-W5 (High)** - the consumed lot keeps its `valueCents` and no inventory→expense entry is posted (see below).
- **BEN-W6 (Medium)** - after the last unit is consumed, the zero-quantity lot stays first in `state.inventory`; `releaseBeneficials` matches by `productId` alone, so every later release without an explicit stocked `lotId` fails `INSUFFICIENT_INVENTORY` even with cash and a stocked lot present.
- **BEN-W9 (Low)** - `beneficial` is admitted by the generated schema (shared migration keys) but not read by this handler; `manage_greenhouse action=beneficials` does read it.
- **BEN-W10 (Low)** - `inventoryLotId` is admitted but ignored; only `lotId`/`lot_id` select a lot.
- **BEN-W17 (Low)** - `INSUFFICIENT_INVENTORY` names neither the blocking lot nor the recovery.

## Verdict

Release action and cost: **Partial.** The charge is state-derived (`field.acres` × published rate, no caller price), the cap is active-only, and refusals are non-destructive. The persisted-lot bookkeeping and the emptied-lot path are defective. No release was executed at runtime.

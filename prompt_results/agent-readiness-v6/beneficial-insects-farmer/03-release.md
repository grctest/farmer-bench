# 03 Release

## Scope

Trace `release_beneficials` and `manage_greenhouse action=beneficials`: schema aliases, phase locks, cash posting, bounded dated records, duplicate IDs, and the under-cover prerequisite.

## Stage verdict

**Partially functional (source-verified)** — both release paths are registered, reachable, validated and write the expected persisted records; the lot-backed variant double-charges and fails to write down inventory value (BI-01), and the under-cover variant is refused for most protected crops (BI-02).

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | One registration each in `fieldWorkToolEntries` (order 24.6) and `greenhouseToolEntries` (order 110.1); neither is a placeholder. |
| Reachable | Pass | Both are M/A/E, unconditionally admitted for the opening state (`availableToolsForState` confirmed read-only), no prerequisite domain. |
| Executed | Pass | `invokeToolCore` → validation → normalization → handler → `releaseBeneficials` (shared seam). |
| Effective | Partial | Cash, dated field record, cap, lot decrement and greenhouse counter are written; lot write-down is missing (BI-01). |
| Observable and recoverable | Pass | Rejections are specific, non-destructive; observation/eligibility expose the next step. |
| Settled and durable | Partial | Ledger and finance agree (invariant verified); inventory NAV is overstated on lot release (BI-01). |
| Repeatable and economical | Partial | Second-day/second-season release works; same-day duplicate refused; ids can recycle after prune (BI-06). |

## Schema and alias parity

| Surface | Provider schema | Dispatch validation schema | Handler reads | Notes | Evidence class |
|---|---|---|---|---|---|
| `release_beneficials` | Generated from `fallbackInputSchema` + required `allOf`: `(fieldId|field_id)` and `(beneficialId|beneficial_id)`. Legal keys come from `TOOL_ARG_KEYS_BY_NAME` + `COMMON_TOOL_ARG_KEYS`; `lotId`/`lot_id` are in the dispatch surface. | Broad per-domain `validationInputSchema`; `validateToolArgs` → `unsupportedToolArgs` | `fieldId`/`field_id`, `beneficialId`/`beneficial_id`, `lotId`/`lot_id` | `field_id`→`fieldId`, `beneficial_id`→`beneficialId`, `lot_id`→`lotId` are mirrored by `TOOL_ARG_ALIASES`/`normalizeToolArgKeys`. The `beneficial` singular alias is **not** read here; a call that uses only `beneficial` fails required-alternative validation. | source-verified |
| `manage_greenhouse` | Generated; no required alternatives; keys include `action`, `verb`, `fieldId`/`field_id`, `beneficialId`/`beneficial_id`, `beneficial`, `lotId`/`lot_id`, `mode`, `setpointC`, `targetHumidityPct`. | Broad per-domain validation | `action`/`verb`; `fieldId`/`field_id`; `beneficialId`/`beneficial`/`beneficial_id`; `lotId`/`lot_id` | The `beneficial` alias is read here (greenhouse-only). Invalid id returns `VALIDATION_ERROR` with `{ fieldId, requested }`; `release_beneficials` returns `UNKNOWN_PRODUCT`. | source-verified |

Provider schema inspection note: generated mutation schemas for both tools carry the broad `COMMON_TOOL_ARG_KEYS` surface (396 properties for `release_beneficials`), not just the six handler keys; that is the existing schema-migration design, not a missing argument.

## Evidence matrix

| Element | Public tool / action & schema | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Field release | `release_beneficials` (M/A/E; required `fieldId`+`beneficialId`) | `fieldWorkToolEntries` order 24.6; `availableToolsForState` admits it at M/A/E; `isToolAvailableInPhase` | `field-work.ts` handler | `releaseBeneficials` | synchronous; no scheduler/order needed | `field.beneficials`: `{ id, beneficialId, releasedYearIndex, releasedDay, untilDay, consumedLotId? }`; `untilDay = min(365, day + persistenceDays - 1)`; active list capped at 6 before append | handler result `costCents`, `releaseId`, `lotId`, `provenanceId`, `suppression`; `beneficialExpiryAlerts` later | `postLedgerEntry`: debit `crop_protection`, credit `cash`; `finance.cashCents = accountBalanceCents(ledger,'cash')` | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/engine/beneficials.ts#releaseBeneficials` | source-verified |
| Under-cover release | `manage_greenhouse action=beneficials` | `greenhouseToolEntries` order 110.1 | `greenhouse.ts` handler | `releaseBeneficials` then `releaseGreenhouseBeneficials` | synchronous | `field.beneficials` plus `field.greenhouseClimate.beneficialReleaseRecords[]` and `beneficialReleases` count | handler result `{ fieldId, beneficialId, costCents }`; greenhouse status/observation | same ledger posting as the field release | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`, `src/farmbench/engine/greenhouse-climate.ts#releaseGreenhouseBeneficials` | source-verified |
| Phase lock | both | `isToolAvailableInPhase`; `invokeToolCore` rejects night mutations with `PHASE_NOT_ALLOWED` | dispatcher | — | — | — | rejection envelope with `enablingTool: 'advance_one_day'` | — | `src/farmbench/runner/dispatcher.ts#invokeToolCore`, `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase` | source-verified |
| Under-cover prerequisite | `manage_greenhouse action=beneficials` | must have `field.greenhouseClimate`; enabling path `manage_greenhouse action=enable` requires `field.protectedStructure` | `greenhouse.ts` handler; `enableGreenhouseClimate` | none on refusal | — | `field.protectedStructure` required; `field.greenhouseClimate` seam | `ENABLING_TOOL_REQUIRED` with `enablingTool: 'manage_greenhouse'`, `requiredAction: 'enable'`; `PREREQUISITE` from enable when no structure | — | `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate` | source-verified |
| Duplicate / same-day | both | handler guard `beneficialReleasedToday` (tool-level only) | `field-work.ts`; `greenhouse.ts` | none (refused before `releaseBeneficials` in the field tool; before payment in greenhouse) | — | compares `releasedYearIndex` and `releasedDay` | `PRECONDITION_FAILED` with `code: 'DUPLICATE_RELEASE'` | no ledger move | `src/farmbench/engine/beneficials.ts#beneficialReleasedToday` | source-verified |
| Cap | both | active releases only, max 6 | handler / engine | `RECORD_CAP_EXCEEDED` before charge | — | `assertCropAnimalCareState` rechecks active count ≤ 6 | rejection code | no ledger move | `src/farmbench/engine/beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD`, `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState` | source-verified |
| Unique id | both | `uniqueBeneficialReleaseId` across all fields | engine | creates `BEN-###` | — | invariant: globally unique across persisted releases | `releaseId` | — | `src/farmbench/core/ids.ts#uniqueBeneficialReleaseId`, `src/farmbench/engine/beneficials.ts#releaseBeneficials` | source-verified |
| Crop gate | both | `beneficialTargetsCrop` | engine (field) / handler (greenhouse) | refuses before charge | — | none | `INCOMPATIBLE_BENEFICIAL` | no ledger move | `src/farmbench/engine/beneficials.ts#beneficialTargetsCrop` | source-verified |
| Cash gate | both | `state.finance.cashCents >= costCents` | engine | refuses before ledger | — | — | `INSUFFICIENT_FUNDS` | no ledger move | `src/farmbench/engine/beneficials.ts#releaseBeneficials` | source-verified |
| Lot consumption | both (`lotId`) | lot must match `beneficial:<id>` and quantity ≥ 1 | engine `consumeBeneficialLot` | decrements `quantity` by 1 | — | `assertHistoryAndGradedLots`: beneficial lot quantity ≥ 0; `valueCents` is unchanged | result `lotId`; `activeBeneficialReleaseView.consumedLotId` | full cash charge still posted; `scoring.ts#collectRawSums` sums `lot.valueCents` (stale) | `src/farmbench/engine/beneficials.ts#consumeBeneficialLot`, `src/farmbench/engine/scoring.ts#collectRawSums` | source-verified |
| Bounded pruned history | engine | `active` filter retains only currently active records and appends the new one | engine | drops inactive records | — | no total-length cap needed because pruning bounds it | `activeBeneficialReleaseView` sees only active | — | `src/farmbench/engine/beneficials.ts#isActiveBeneficialRelease` | source-verified |

## Trace

1. **Registration.** `fieldWorkToolEntries` defines `release_beneficials` at order 24.6 (M/A/E); `greenhouseToolEntries` defines `manage_greenhouse` at order 110.1 (M/A/E). `TOOL_REGISTRY` spreads them once; `exportToolSchemas` exports both through the provider-visible filter; neither name is in `PLACEHOLDER_TOOL_NAMES`.
2. **Validation and normalization.** `invokeToolCore` checks phase, then shape, then calls `validateToolArgs` (which normalizes and enforces `validationInputSchema` via Ajv, then the ignored-arg policy). `normalizeToolArgKeys` mirrors snake keys to camelCase. Required alternatives are enforced for `release_beneficials`; an empty native call fails `VALIDATION_ERROR`, not a handler `UNKNOWN_*`.
3. **Field handler.** Validates `beneficialId` via `isBeneficialId` (invalid → `UNKNOWN_PRODUCT`), pre-checks same-day duplicate, delegates to `releaseBeneficials`, then returns cost/price basis/acres/release id/lot id/provenance/suppression.
4. **Engine mutation.** `releaseBeneficials` verifies field, profile, active crop, `beneficialTargetsCrop`, active cap, lot match/quantity, and cash. Cost is `max(1, round(acres * costCentsPerAcre))`. It posts one balanced ledger entry (debit `crop_protection`, credit `cash`), updates `finance.cashCents`, decrements the matching lot quantity (if any), creates a record with `releasedYearIndex`/`releasedDay` and a clipped `untilDay`, and writes `[...active, release]` to the field. All failure paths return the input state unchanged.
5. **Under-cover path.** `manage_greenhouse action=beneficials` repeats the field/crop gate, requires the climate seam (`ENABLING_TOOL_REQUIRED` with `requiredAction: 'enable'`), the same-day check, the active greenhouse cap, then calls `releaseBeneficials` and, only on success, `releaseGreenhouseBeneficials` to append a dated greenhouse record. If the latter fails, the handler returns the original state (charge and field record are not persisted).
6. **Night.** Nothing is scheduled for field releases; `advanceGreenhouseNight` (called from `createLaborSystem`/`runNightDomainPasses`) recomputes the greenhouse reliable count from the dated records each night.
7. **Invariants.** The invariant hub calls `assertHistoryAndGradedLots` and `assertCropAnimalCareState` (release cap and global id uniqueness, `untilDay` bounds) and the ledger/cash agreement check (`accountBalanceCents(ledger,'cash') === finance.cashCents`).

## Findings linked

- BI-01 (Medium): lot-backed release charges cash and consumes the lot without writing down `lot.valueCents`; NAV is left at the pre-consumption book value.
- BI-02 (Medium): under-cover release is dead for typical greenhouse crops because no beneficial targets a published pest guild of those crops.
- BI-04 (Medium): the greenhouse release is priced on whole-field acres and its disease effect is applied field-wide, not by `protectedCoverShare`.
- BI-06 (Low): pruned release records let `uniquePrefixedId` recycle `BEN-###` ids on a later cycle.
- BI-05 (Low): greenhouse release records use absolute ordinals and survive year rollover.

## Status

- Evidence class: `source-verified`; no runtime probe.
- Outcome: both release paths are wired; economy and under-cover coverage are partial.


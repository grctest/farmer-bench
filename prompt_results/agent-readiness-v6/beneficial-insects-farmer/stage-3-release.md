# Stage 3 - Release

Trace `release_beneficials` and `manage_greenhouse action=beneficials`: schema aliases, phase locks, cash posting, bounded dated records, duplicate IDs, and the under-cover prerequisite.

Verdict: **Partially functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | One registration each: `release_beneficials` in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`field-work.ts:1720-1798`, domain `field_work`, phase `M/A/E`) and `manage_greenhouse` in `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` (`greenhouse.ts:40-285`, domain `field_work`, phase `M/A/E`). | source-verified |
| Schema parity | `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` records `release_beneficials: [action, beneficialId, beneficial_id, fieldId, field_id, lotId, lot_id]` and `manage_greenhouse: [action, beneficial, beneficialId, beneficial_id, fieldId, field_id, mode, setpointC, targetHumidityPct, verb]`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` mirrors `field_id`, `beneficial_id`, `lot_id`. | source-verified |
| Aliases | Field handler reads `fieldId|field_id` and `beneficialId|beneficial_id` (`field-work.ts:1731-1736`); greenhouse handler additionally reads the `beneficial` alias (`greenhouse.ts:136-141`). | source-verified |
| Phase lock | Both declare `M/A/E`; dispatcher mutation locks apply the same phase code. | source-verified |
| Reachable | Field release needs a planted crop with a published targeted guild; greenhouse release needs the same plus an enabled climate seam (`greenhouse.ts:157-168`, `ENABLING_TOOL_REQUIRED` naming `manage_greenhouse action=enable`). Cash or a matching lot is required. | source-verified |
| Executed | `src/farmbench/engine/beneficials.ts#releaseBeneficials` locates the field, validates product/crop, filters active records before the cap, finds the optional lot, prices `max(1, round(acres * costCentsPerAcre))`, posts `crop_protection` debit / `cash` credit through `postLedgerEntry`, allocates `src/farmbench/core/ids.ts#uniqueBeneficialReleaseId` across all fields, and writes `{ id, beneficialId, releasedYearIndex, releasedDay, untilDay: min(365, day + persistenceDays) }` (`beneficials.ts:133-221`). | source-verified |
| Duplicate | Same beneficial released on the same field/day is refused `PRECONDITION_FAILED` / `DUPLICATE_RELEASE` before charging (`field-work.ts:1744-1758`; `greenhouse.ts:169-181`). | source-verified |
| Cap | `MAX_BENEFICIAL_RELEASES_PER_FIELD` (6) counts only active records (`beneficials.ts:152-158`; greenhouse `greenhouse.ts:182-191` over `activeGreenhouseBeneficialReleaseCount`). | source-verified |
| Persisted/invariants | `assertCropAnimalCareState` (`src/farmbench/engine/state/invariants-extra.ts:448-496`) rejects an active cap breach, duplicate release id across fields, unknown organism, `untilDay < releasedDay` or `untilDay > 365`; the greenhouse check rejects a bad count or record/count disagreement (`invariants-extra.ts:1139-1147`). | source-verified |
| Settled | Ledger is the cash authority: cash is recomputed with `accountBalanceCents(ledger,'cash')` (`beneficials.ts:210-219`). The input lot, when consumed, is decremented in quantity only (`consumeBeneficialLot`, `beneficials.ts:224-233`). | source-verified |

## Trace

- Field: `release_beneficials { fieldId, beneficialId, lotId? }` -> `releaseBeneficials` -> field `beneficials[]` + ledger + inventory. Success data: cost, price basis, acres, release id, lot id or null, provenance id, suppression (`field-work.ts:1770-1794`).
- Under cover: `manage_greenhouse { action: 'beneficials', fieldId, beneficialId|beneficial, lotId? }` -> validates crop target and climate seam -> duplicate/cap checks -> `releaseBeneficials` (charges cash or lot) -> `releaseGreenhouseBeneficials` (`greenhouse-climate.ts:570-601`) appends a dated `{ releasedOrdinal, expiresOrdinal }` record with 28-day persistence and rewrites `beneficialReleases`.
- Night: `src/farmbench/engine/labor-system.ts:557` calls `advanceGreenhouseNight`, which recomputes active records each night (`greenhouse-climate.ts:390-472`) so expired releases drop out; the counter is not a frozen integer.
- Recovery: an omitted greenhouse seam returns `ENABLING_TOOL_REQUIRED` with `requiredAction: 'enable'`; an incompatible organism returns `INCOMPATIBLE_BENEFICIAL`; insufficient cash returns `INSUFFICIENT_FUNDS` without mutating state.

## Defects

- **BI-01 (Medium)**: with a matching `beneficial:<id>` lot present, the release still charges full cash and consumes one unit without reducing the lot's `valueCents`, so the agent pays twice and NAV keeps the value of a unit that no longer exists.
- **BI-05 (Low)**: `manage_greenhouse` reads `lotId` but the recorded handler surface omits it, so `FARMBENCH_STRICT_SCHEMAS=1` would reject a legitimate `lotId` as `unsupportedArgs`.
- **BI-06 (Low)**: an unknown organism id returns `UNKNOWN_PRODUCT` from `release_beneficials` but `VALIDATION_ERROR` from `manage_greenhouse`.

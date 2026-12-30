# Stage 2 — Release action and cost

**Verdict: Functional (source-verified); two Low pricing drifts remain open.**

## Audited entity and scenario

`lady_beetle` on a planted soybean field of `A` acres; seed `lady-beetle-audit-2026`, ruleset `realism_v1`, opening `standard`, horizon 365 days.

## Exposed and reachable

| Check | Evidence | Result |
|---|---|---|
| Registry entry | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (line 1876, order 24.6) | one entry `release_beneficials`, action `release_beneficials`, domain `field_work`, phase `M/A/E` |
| Provider-visible | `src/farmbench/tools/registry.ts#providerVisibleTools` (line 1006); no `placeholder` / `agentSafe: false` | visible |
| Unique | `src/farmbench/tools/registry.ts#TOOL_BY_NAME` throws on duplicate construction | one registration |
| Phase gate | `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase` (line 152) normalises `M/A/E` | callable morning/afternoon/evening; rejected in night/reflection |
| Reachability | `src/farmbench/tools/registry.ts#availableToolsForState` (line 1092) | no domain prerequisite; only a planted crop + cash are needed |
| Required alternatives | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS.release_beneficials` (line 578) | requires `fieldId`/`field_id` and `beneficialId`/`beneficial_id` |
| Input alias surface | `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` (includes `fieldId`, `field_id`, `lotId`, `lot_id`, `beneficialId`) | `lotId`/`lot_id` admitted; handler forwards `lotId` as `options` |
| Dispatcher routing | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (line 1124) → `invokeTool` → handler | `validateToolArgs` runs first; handler receives normalised args |

## Handler → engine mutation

- Handler: `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (line 1876).
- Engine: `src/farmbench/engine/beneficials.ts#releaseBeneficials` (line 129).

Steps actually present:

1. Validates `beneficialId` via `isBeneficialId`; unknown id returns `UNKNOWN_PRODUCT` with the original state (no write).
2. Same-day duplicate guard in the handler calls `beneficialReleasedToday` (`beneficials.ts:87`) and returns `PRECONDITION_FAILED` with `code: 'DUPLICATE_RELEASE'`; no write.
3. `releaseBeneficials` resolves the field (`UNKNOWN_FIELD`), reads the active crop (`NO_ACTIVE_CROP`), and calls `beneficialTargetsCrop` (`beneficials.ts:448`) for `INCOMPATIBLE_BENEFICIAL`.
4. Cap is checked against **active** releases only with `isActiveBeneficialRelease` (`beneficials.ts:75`) → `RECORD_CAP_EXCEEDED`.
5. Optional lot lookup: `productId = beneficialInputProductId(beneficialId)` = `beneficial:lady_beetle`; if an explicit `lotId` is supplied it must match a matching-product lot (`INSUFFICIENT_INVENTORY`); an existing matching lot with `quantity >= 1` is decremented by exactly one unit via `consumeBeneficialLot`.
6. Cost: `Math.max(1, Math.round(field.acres * profile.costCentsPerAcre))` → 1,800¢ × acres.
7. Cash check against `state.finance.cashCents` → `INSUFFICIENT_FUNDS` before any posting.
8. Release record: `uniqueBeneficialReleaseId` from `core/ids.ts` (global across fields), `releasedYearIndex`, `releasedDay`, `untilDay = Math.min(365, day + persistenceDays - 1)`, optional `consumedLotId`.
9. Ledger: `postLedgerEntry` debits `crop_protection` and credits `cash` (`src/farmbench/engine/ledger.ts` has `crop_protection` expense at line 94); `finance.cashCents` is recomputed with `accountBalanceCents(ledger, 'cash')`.
10. Persists via `fields[fieldIndex] = { ...field, beneficials: [...active, release] }` and returns `{ costCents, releaseId, lotId? }`.

Handler result on success (handler lines 1920–1947) returns: `fieldId`, `beneficialId`, `costCents`, `priceBasis: 'per_acre'`, `acres`, `releaseId`, `lotId`, `provenanceId`, and a `suppression` value derived from `cropRelevantBeneficialSuppression`.

## Rejection is non-destructive

Every failure branch returns the original `state` object (the handler returns `{ state, code, ... }` and `releaseBeneficials` returns `{ ok: false, code }` before building any next state). No ledger entry and no inventory mutation occurs on refusal.

## Observation / settlement touchpoints

- Result is visible to the agent immediately (cost, price basis, acres, release id, lot id, provenance id).
- The record feeds `activeBeneficialReleaseView` in observation and scouting (stage 6).
- `assertStateInvariants` (dispatcher commit and tick) validates the record: unique id, valid beneficial id, `untilDay >= releasedDay`, `untilDay <= 365`, and active-count ≤ 6 (`src/farmbench/engine/state/invariants-extra.ts:537`).

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| Tool is exposed exactly once and phase-gated M/A/E | `source-verified` | `src/farmbench/tools/registry/field-work.ts:1876`; `registry.ts#TOOL_BY_NAME` |
| Schema requires field + beneficial with aliases | `source-verified` | `src/farmbench/tools/registry.ts:578` |
| `lotId`/`lot_id` is admitted and forwarded | `source-verified` | `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`; handler line 1890/1915 |
| Cost = 1,800¢ × acres | `source-verified` | `beneficials.ts#releaseBeneficials` (`costCentsPerAcre` product) |
| Matching input lot decremented by one | `source-verified` | `beneficials.ts#consumeBeneficialLot`; `tests/unit/biofixes-beneficials.test.ts` (committed artifact) |
| Six active-release cap enforced | `source-verified` | `beneficials.ts:150-153` |
| Rejected release posts no cash/inventory | `source-verified` | handler and engine early returns; `state` unchanged |
| Success result returns `releaseId`/`lotId`/`provenanceId`/`priceBasis` | `source-verified` | `field-work.ts` lines 1920–1947; `tests/beneficial-release.test.ts` (committed artifact) |
| Catalog product is priced `each` at 1,800¢ | `source-verified` | `src/farmbench/catalog/data/products/bee_supply.json:66` |

## Open drifts

- **L-01** — `untilDay` is clamped to 365, but the full per-acre price is still charged for the truncated window (and the release result does not report the truncation). See `findings-and-fixes.md`.
- **L-02** — the per-acre charge is applied alongside a catalog input lot priced in `each` units; buying a lot and then releasing pays both the lot and the per-acre band. See `findings-and-fixes.md`.


# Stage 2 — Release action and cost

**Verdict: Functional (source-verified); two Low pricing drifts remain open.**

## Exposed and reachable

| Check | Evidence | Class |
|---|---|---|
| Registry entry | `src/farmbench/tools/registry/field-work.ts:1876` — order 24.6, name/action `release_beneficials`, domain `field_work`, phase `M/A/E` | `source-verified` |
| Provider-visible | `providerVisibleTools` (`registry.ts:1006`) admits it; no `placeholder` or `agentSafe:false` | `source-verified` |
| Phase gate | `isToolAvailableInPhase` (`registry-types.ts:152`) accepts morning/afternoon/evening (`M/A/E`) and rejects night/reflection | `source-verified` |
| Reachability | `availableToolsForState` (`registry.ts:1092`) applies no prerequisite or availability predicate to this tool | `source-verified` |
| Required alternatives | `REQUIRED_TOOL_ARGS.release_beneficials` (`registry.ts:578`) requires `fieldId|field_id` and `beneficialId|beneficial_id` | `source-verified` |
| Schema admits arguments | Generated schema is built from `fallbackArgKeysFor` + `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1392-1411`), which include `fieldId`, `field_id`, `beneficialId`, `beneficial_id`, `lotId`, `lot_id`; empty call fails `VALIDATION_ERROR` (`tests/unit/crossfixes-codes-schema.test.ts:97`, committed artifact) | `source-verified` / `committed-artifact` |
| Dispatcher routing | `invokeTool` → `invokeToolCore` runs `normalizeToolArgKeys` and `validateToolArgs` before the handler (`src/farmbench/runner/dispatcher.ts:1401-1402`); content-addressed idempotency key prevents same-round replay charging twice | `source-verified` |

## Handler → engine mutation

Handler: `src/farmbench/tools/registry/field-work.ts:1876`.
Engine: `src/farmbench/engine/beneficials.ts#releaseBeneficials` (`:129`).

Verified steps:

1. `isBeneficialId(beneficialId)` → `UNKNOWN_PRODUCT` on an invalid id, no
   write (`field-work.ts:1890`).
2. Same-day duplicate guard `beneficialReleasedToday` → `PRECONDITION_FAILED`
   with `data.code: 'DUPLICATE_RELEASE'`, no write
   (`field-work.ts:1897-1910`; `beneficials.ts:87`).
3. `releaseBeneficials` resolves the field (`UNKNOWN_FIELD`), reads
   `field.cropStand?.cropId` (`NO_ACTIVE_CROP`), and gates through
   `beneficialTargetsCrop` (`INCOMPATIBLE_BENEFICIAL`) — all before any charge
   (`beneficials.ts:135-149`).
4. Cap counts only active releases via `isActiveBeneficialRelease`; `>= 6`
   returns `RECORD_CAP_EXCEEDED` (`beneficials.ts:150-154`, `:75`).
5. Optional input lot: product id is `beneficial:parasitic_wasp`
   (`beneficialInputProductId`, `beneficials.ts:70`). A matching lot (or the
   explicit `lotId`) with quantity ≥ 1 is decremented by exactly one unit via
   `consumeBeneficialLot` (`beneficials.ts:214-228`); a missing explicit lot or
   an empty lot returns `INSUFFICIENT_INVENTORY` before charging. The input
   product row is purchasable in `bee_supply.json` (`unit: each`,
   2,600 ¢), and `order_input` stores the product unit on the lot
   (`src/farmbench/engine/input-market.ts:914`).
6. Cost is `Math.max(1, Math.round(field.acres * 2600))`
   (`beneficials.ts:168-171`). Cash is checked against
   `state.finance.cashCents` (`INSUFFICIENT_FUNDS`) before the ledger post.
7. Release record persists `id` (global `BEN-*` via
   `uniqueBeneficialReleaseId`, `core/ids.ts:396`), `beneficialId`,
   `releasedYearIndex`, `releasedDay`, `untilDay = Math.min(365, day + 24)`,
   and optional `consumedLotId` (`beneficials.ts:175-184`).
8. Ledger: `postLedgerEntry` debits `crop_protection` and credits `cash`;
   `finance.cashCents` is recomputed from the ledger
   (`beneficials.ts:186-199`; account `crop_protection` in
   `src/farmbench/engine/ledger.ts:94`).
9. Success data returns `costCents`, `priceBasis:'per_acre'`, `acres`,
   `releaseId`, `lotId`, `provenanceId`, and a `suppression` value
   (`field-work.ts:1920-1947`).

## Rejection is non-destructive

Every failure branch returns the original `state` object (the handler returns
`{ state, code, ... }` and `releaseBeneficials` returns `{ ok:false, code }`
before constructing a next state). No ledger write and no inventory mutation
occur on refusal.

## Observation and settlement touchpoints

- The result is immediately visible to the agent (cost, price basis, acres,
  release id, lot id, provenance id, suppression).
- The persisted record drives `activeBeneficialReleaseView` and
  `fieldPestSuppression` in later ticks.
- `assertStateInvariants` validates the record: active-count ≤ 6, unique global
  release id, valid `beneficialId`, `untilDay >= releasedDay`, `untilDay <= 365`
  (`src/farmbench/engine/state/invariants-extra.ts:537-565`).
- Inventory lots with `beneficial:` product ids are checked for negative
  quantity (`invariants-extra.ts:2620-2625`).

## Open pricing drifts

- **PW-04 (Low):** the 2,600 ¢/ac band is charged against a catalog lot priced
  2,600 ¢ **per each**; buying a lot and releasing both pay.
- **PW-05 (Low):** a late-season release is clamped to day 365 but still
  charges the full per-acre band; the handler result omits
  `windowTruncated`/`effectiveDays` (the observation view does expose it).

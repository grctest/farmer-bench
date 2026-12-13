# Findings and fixes

## Resolved since prior audit

The older run in this folder was read from git history as historical evidence and re-checked in current source:

| Prior id | Status | Current evidence |
|---|---|---|
| F1 processor acceptance trusts caller booleans | **Still open** | [[src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance]] (`:964-1024`) still takes disease booleans; both call sites gate first (`markets.ts:1505`, `registry-livestock-depth.ts:528`) (now F2, Low). |
| F2 control-zone/standstill distance | **Still open** | [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]] `:610`, `:641-655` (now F1, Medium). |
| F3 honey hold covers only `honey_extracted` | **Invalidated** | `honey_extracted` is the only saleable hive product id, and every traced outlet consults [[src/farmbench/engine/food-safety.ts#apiarySaleBlocked]]; retained as a hardening note, not a finding. |
| F4 disease countdown has no year stamp | **Still open (Low)** | `HerdDiseaseState.daysRemaining` is relative (`herd-care-state.ts:77-88`); single decrement at `livestock-disease.ts:212`, clear at `:256-258` (now F3). |
| F5 implementation-map docs absent | **Still open (coverage caveat)** | The four documents are absent from `lat.md/`; reported in README coverage caveats. |
| NEW-01 partial-cash evasion fine forgiven | **Resolved** | [[src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine]] now posts the unpaid remainder to `accounts_payable` (`livestock-sale-gate.ts:391-411`) behind the once key, so a low-cash evasion is a real liability, not a closed marker. |

One finding (F1) is carried from the shared gate; no new defect was added.

## Critical

None.

## High

None.

## Medium

### F1 — Control-zone/standstill distance can come from a caller and is skipped for unresolved non-avian herds

- **Where**: [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]] (`livestock-sale-gate.ts:290` input, `:456` persisted resolver, `:610` precedence, `:641-655` avian-only fallback).
- **Caller chain**: `livestockSaleGate` → distance → [[src/farmbench/engine/livestock-reportable.ts#insideStandstillRadius]]/[[src/farmbench/engine/livestock-reportable.ts#insideControlZone]].
- **Persisted before/after**: no write; `premisesId`/`movements` give distance, but the caller value wins when supplied and the zone check is skipped when distance is unresolved and the species is not avian.
- **Ledger/NAV effect**: an in-zone animal can be sold, understating quarantine liability and overstating NAV.
- **Evidence class**: source-verified. No production caller supplies the distance field (tests only under `tests/unit/entity-readiness/`), so the override is latent; the skip is live.
- **Fix**: derive distance from persisted state only; delete the caller field or use it only when persisted distance is `undefined`. Block all species with `CONTROL_ZONE_BLOCK` when a zone exists and distance is unresolved.
- **Positive regression**: linked premises 2 mi from an HPAI herd → blocked with zone days; caller distance 30 → still blocked.
- **Negative regression**: 30 mi away → sale proceeds; no zone → unchanged.

## Low

### F2 — Processor acceptance helper trusts caller booleans

- **Where**: [[src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance]] (`:964-1024`).
- **Caller chain**: delivery handlers at `markets.ts:1722` and `registry-livestock-depth.ts:676`, both after a successful `livestockSaleGate`.
- **Persisted before/after**: no write; the helper reads only arguments.
- **Ledger/NAV effect**: latent only. A future caller could pass stale booleans and mint processor cash.
- **Evidence class**: source-verified (defense-in-depth drift).
- **Fix**: require the gate result or `HerdState` and derive the booleans; refuse when the gate is absent or `allowed=false`.
- **Positive regression**: withdrawing herd → refused, head unchanged.
- **Negative regression**: clean herd → accepted once.

### F3 — Disease countdown has no absolute until stamp

- **Where**: [[src/farmbench/engine/state/herd-care-state.ts#HerdDiseaseState]] (`:77-88`).
- **Detail**: `daysRemaining` is relative; the absolute anchor is the paired `HealthEpisodeState.startedYearIndex`. Source shows one decrement per pass (`livestock-disease.ts:212`) and clear at ≤ 0 (`:256-258`), so no double-decrement or silent clear is supported; the gap is auditability.
- **Evidence class**: source-verified (shape); boundary behaviour reasoned, not replayed.
- **Fix**: add `untilYearIndex`/`untilDay` or assert the episode link, plus an invariant.
- **Positive regression**: disease across day 365 keeps a monotone countdown and quarantine.
- **Negative regression**: cured herd clears quarantine.

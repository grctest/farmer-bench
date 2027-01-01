# Findings and fixes

Re-derived on 2026-12-29 from the current tree, with fixed-seed (`seed: '1'`) dispatcher probes through `createSession` / `invokeTool`. Evidence classes: `runtime-probed` where a probe output is cited; `source-verified` where only the caller chain is cited.

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | Critical | Default run silently settles direct. `src/farmbench/tools/registry/markets-tool-sell-spot.ts:81` `hasDeliveryInfrastructure` omits `state.configId === 'standard'` and `extendedSystems.delivery.enforcement`, so line 283 forces `enforceDelivery=false` even though `src/farmbench/engine/market-system.ts:289` `deliveryEnforcementEnabled(state)` is `true`. Probe `run/probe-default.out.json`: `deliveryEnforcementEnabled(state)=true`, `sell_spot` → `OK`, cash +45,885c, lot stays in `grain_bin_hopper`; same call with `enforceDelivery:true` → `DELIVERY_REQUIRED`. | Delete the local predicate. In `sell_spot` use `const enforceDelivery = effectiveDeliveryEnforcement(state, input['enforceDelivery']);` (already imported from `./logistics.ts`, which delegates to the engine authority at `logistics.ts:290`). Add regression: fresh `seed:'1'` standard state (no `elevator` seam) must return `DELIVERY_REQUIRED`. |
| F-02 | High | Agent observation hides the enforcement policy. `get_observation` → `buildObservation` → `buildSalesObservationSlices` (`observe-views.ts:1574`) returns `saleableLots`, `gradeDiscountLadder`, `assetSales`, `elevator` but no `deliveryEnforcementEnabled` and no `haul_load` enabling hint. Only the UI session observation exposes it (`src/_elysia/app/src/sessions/observation.ts:1645`). Probe `run/probe-default.out.json`: `observationEnforcementGrep: null`. | Add `deliveryEnforcementEnabled: deliveryEnforcementEnabled(state)` to the sales slice (import from `market-system.ts`), and when true mark non-at-elevator saleable lots with `requiresDelivery: true` / `enablingTool: 'haul_load'`. |
| F-03 | High | `sell_spot` response misreports the policy: returns `deliveryEnforcementEnabled: false` on a run where the engine authority is `true` (probe `run/probe-default.out.json` `defaultSell.deliveryEnforcementEnabled: false`). | Fixed automatically by F-01; echo the engine-derived boolean, never the local gating result. |
| F-04 | Medium | `priceCentsPerBu` is silently ignored rather than rejected. `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:221`) lacks `priceCentsPerBu` (the grain quote arg `settle_elevator` uses), so `sell_spot(priceCentsPerBu: 99999)` returns `OK` (default probe) or `DELIVERY_REQUIRED` (enforced probe) instead of `CALLER_PRICING_IGNORED`. `priceCents` is correctly rejected. | Add `priceCentsPerBu`, `price_cents_per_bu`, `priceCentsPerLb`, `priceCentsPerKg` to `IGNORED_SALE_PRICE_ARGS` (or generalise the check to any `*price*` key with a rejection). |
| F-05 | Medium | Duplicated policy predicate. `hasDeliveryInfrastructure` (`markets-tool-sell-spot.ts:81`) reimplements `deliveryEnforcementEnabled` and has already drifted (F-01). | Single source of truth: delete the local helper and call the engine authority via `effectiveDeliveryEnforcement` everywhere. |
| F-06 | Medium | The escalation argument `enforceDelivery` and `scheduleHaul` are not discoverable from the tool schema. `input-schema-fallbacks.ts` documents `enforceDelivery` only for `settle_elevator`, and `sell_spot` has no fallback entry; its description never mentions delivery. | Add a `sell_spot` entry with `enforceDelivery` and `scheduleHaul` dispositions, and mention delivery enforcement in the `sell_spot` tool description. |
| F-07 | Low | Missed-window notice names `enablingTool: 'manage_markets'` (`MARKET_REALIZED_LOSS_ENABLING_TOOL`, `market-system.ts:147`) even though the fix for a missed delivery is `schedule_delivery` / `haul_load`. Probe `run/probe-miss.out.json`: notice `NOTICE-DELIVERY-MISSED-0-201-DELIVERY-1`, `enablingTool: 'manage_markets'`. | Point the delivery-miss notice at `schedule_delivery` (next booking) or `haul_load` (deliver before the window closes), or document the manage_markets readout purpose in the message. |

## Positive confirmations

- `deliveryEnforcementEnabled` has a live caller chain: `market-system.ts:289` ← `logistics.ts:290` `effectiveDeliveryEnforcement` ← `sell_spot` / `haul_load` / `settle_elevator`.
- `applyDeliveryWindowMisses` has a live caller: `createMarketSystem` night step (`market-system.ts:573`), wired in `systems.ts:278`; probe shows standing 70→64 and 800c penalty.
- `DELIVERY_REQUIRED` names `haul_load`; booking alone does not settle; `haul_load` requires a same-day booking (`SLOT_REQUIRED`); `settle_elevator` refuses un-hauled lots (`NOT_AT_ELEVATOR`).
- `DELIVERY_SCHEDULED` (scheduleHaul), `DELIVERY_DEFERRED` (single ticket > 5,000 bu/day), and delivered `sell_spot` / `settle_elevator` all route and settle real ledger cash.
- Caller-supplied prices in the published list are rejected with `CALLER_PRICING_IGNORED`.

## Non-blocking observations

- Enforcement is spot-only: `sell_direct` has no delivery gate (`src/farmbench/tools/registry/market-channels.ts`), so a direct channel can bypass physical delivery. Out of this lens (the persona does not use direct channels) but worth a guard.
- `get_market_standing` and the `sales.elevator` slot readout are the only pre-sale delivery information; neither reports the enforcement flag.


## Implementation status

Verified 2026-12-31 against the current tree with fixed-seed (`seed: '1'`) dispatcher probes and
targeted `bun test` runs. All findings are implemented and verified; nothing is left as a follow-up.

| Id | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F-01 | Critical | Implemented and verified | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` now resolves `effectiveDeliveryEnforcement(state, input['enforceDelivery'])`; the duplicated `hasDeliveryInfrastructure` predicate is gone | `run/probe-default.ts` → default `sell_spot` returns `DELIVERY_REQUIRED` (cash 0, lot 1000 in `grain_bin_hopper`); `tests/unit/sales-tails-delivery.test.ts` ("standard opening: sell_spot cannot bypass the delivery gate"); `tests/unit/agent-sales-readiness-v2-delivery-enforcement.test.ts` F-01 test | A plain standard run now refuses undelivered spot sales; a caller can no longer opt out with `enforceDelivery: false` |
| F-02 | High | Implemented and verified | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` publishes `sales.deliveryEnforcementEnabled`, `sales.deliveryEnablingTool: 'haul_load'` and per-lot `requiresDelivery: true` + `enablingTool: 'haul_load'` for lots not at the elevator; `src/farmbench/engine/observe.ts#SalesObservation` / `#SaleableLotObservation` gained the optional fields | `run/probe-default.ts` → `observationSalesKeys` includes `deliveryEnforcementEnabled`, `deliveryEnablingTool`, `observationEnforcementGrep` matches; new tests F-02 (bin lot flagged, elevator lot not flagged) | Observation now exposes the run-level delivery policy and the haul requirement before a sale is attempted |
| F-03 | High | Implemented and verified | `sell_spot` echoes the engine-derived boolean (follows F-01) | `run/probe-default.ts` delivered-lot path; new test F-03 (delivered lot settles OK with `deliveryEnforcementEnabled: true`); `tests/unit/sales-tails-delivery.test.ts` ("the same seeded lot settles once it is physically at the elevator") | Response no longer reports a local gating result that contradicts the engine authority |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` contains `priceCentsPerBu` | `run/probe-default.ts` → `sell_spot(priceCentsPerBu: 99999)` returns `INVALID_SALE` / `CALLER_PRICING_IGNORED`; new test F-04 | Caller grain price spellings are rejected instead of silently dropped |
| F-05 | Medium | Implemented and verified | Duplicate `hasDeliveryInfrastructure` removed; single authority is `deliveryEnforcementEnabled` via `effectiveDeliveryEnforcement` | `rg hasDeliveryInfrastructure src/` → 0 hits; F-01 probe/tests | None |
| F-06 | Medium | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.ts#AUDITED_TOOL_ARG_KEYS.sell_spot` classifies `enforceDelivery`, `scheduleHaul`, `schedule_haul`, `truckId` as honoured; `sell_spot` description in `markets-tool-sell-spot.ts` documents `DELIVERY_REQUIRED`, `scheduleHaul`, `enforceDelivery` and `sales.deliveryEnforcementEnabled` | new test F-06 (`scheduleHaul: true, enforceDelivery: true` returns `DELIVERY_SCHEDULED`; description contains `DELIVERY_REQUIRED` and `scheduleHaul`) | `sell_spot` callers can discover the delivery escalation arguments from the tool contract |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` sets the delivery-miss notice `enablingTool: 'schedule_delivery'` | `run/probe-miss.ts` re-run → notice `NOTICE-DELIVERY-MISSED-0-201-DELIVERY-1`, `enablingTool: 'schedule_delivery'`; new test F-07 | A missed-delivery notice now points at the tool that fixes it |
| NB-1 | Non-blocking | Reviewed, intentional | none | `sell_direct` (`src/farmbench/tools/registry/market-channels.ts`) is a farm-gate/direct channel; no change | Direct/CSA outlets have no elevator receiving leg, so the elevator delivery gate does not apply to them |
| NB-2 | Non-blocking | Implemented and verified | `src/farmbench/tools/registry/market-channels.ts#get_market_standing` reports `deliveryEnforcementEnabled` and `deliveryEnablingTool: 'haul_load'`; the sales slice (F-02) also reports it | new test "get_market_standing reports the run delivery policy" | Pre-sale reads report the run delivery mandate |

### Notes on evidence drift

- `run/probe-deferred.ts` (unchanged) requests 6,000 bu and now settles `OK` because the ranked
  destination `coop_contract` publishes 6,000 bu/day in
  `src/farmbench/catalog/data/grain-handling/receiving.json` (the audit observed 5,000). The
  `DELIVERY_DEFERRED` branch itself is intact and verified by the new test requesting 7,000 bu
  (returns `DELIVERY_DEFERRED`, `deferredBu` > 0).
- The older stored probe outputs under `run/` are left untouched as audit evidence; the
  verification table records the fresh runs.

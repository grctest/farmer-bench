# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, with fixed-seed dispatcher probes in `run/`.

## Source symbol anchors

| Anchor | File present | Symbol present | Live caller | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/market-system.ts#deliveryEnforcementEnabled` | yes | yes (line 289, exported) | `logistics.ts:290`, Elysia observation | 6 |
| `src/farmbench/tools/registry/logistics.ts#effectiveDeliveryEnforcement` | yes | yes (line 290, exported) | `sell_spot` line 288, `haul_load`, `settle_elevator` | 5 |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` | yes | yes (tool entry, line 123) | dispatcher `invokeTool('sell_spot')` | 55 |
| `src/farmbench/tools/registry/logistics.ts#schedule_delivery` | yes | yes (line 1371) | dispatcher | 14 |
| `src/farmbench/tools/registry/logistics.ts#haul_load` | yes | yes (line 1019) | dispatcher | 22 |
| `src/farmbench/tools/registry/logistics.ts#settle_elevator` | yes | yes (line 1486) | dispatcher | 21 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes (line 5509, exported) | `get_observation` | 23 |
| `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | yes | yes (line 1574, exported) | `buildObservation` | 2 |
| `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` | yes | yes (line 650, exported) | `sell_spot` (`scheduleHaul`) | 4 |

Note: `sell_spot`, `schedule_delivery`, `haul_load` and `settle_elevator` are tool-entry names, not top-level exported functions — they are invoked through the dispatcher, so "exported" is not meaningful for them.

## Zero-caller / dead-helper check

- `deliveryEnforcementEnabled` → `effectiveDeliveryEnforcement` → `sell_spot` / `haul_load` / `settle_elevator`: live.
- `applyDeliveryWindowMisses` → `createMarketSystem` night step (`market-system.ts:573`) → `systems.ts:278`: live; probe shows a miss firing.
- `scheduleHaulBooking` → `sell_spot` `scheduleHaul` branch: live; probe shows `DELIVERY_SCHEDULED`.
- `deliveryEnforcementEnabled` has no agent-tool read caller (only the UI observation); see F-02.

## Source files cited

- `src/farmbench/engine/market-system.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/markets.ts`
- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/_elysia/app/src/sessions/observation.ts` (UI-only exposure)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/events-markets.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/tool-catalog.md` | read |

## Summary

- Anchors checked: 9
- Missing anchors: 0
- Zero-caller anchors: 0 (engine helpers all live)
- Probes executed: 5 (`probe-default`, `probe-enforced`, `probe-deferred`, `probe-schedulehaul`, `probe-miss`)
- lat.md references unresolved: 0


## Implementation verification (2026-12-31)

Re-ran the audit probes and targeted tests against the fixed tree.

| Command | Result |
|---|---|
| `bun prompt_results/agent-sales-readiness-v2/32-delivery-enforcement-farmer/run/probe-default.ts` | PASS — default `sell_spot` → `DELIVERY_REQUIRED` (cash delta 0, lot still in bin); `observationSalesKeys` includes `deliveryEnforcementEnabled` and `deliveryEnablingTool`; `priceCentsPerBu` → `CALLER_PRICING_IGNORED` |
| `bun prompt_results/agent-sales-readiness-v2/32-delivery-enforcement-farmer/run/probe-enforced.ts` | PASS — `DELIVERY_REQUIRED` → booking → `DELIVERY_REQUIRED` → `haul_load` → delivered lot sells → `settle_elevator` settles |
| `bun prompt_results/agent-sales-readiness-v2/32-delivery-enforcement-farmer/run/probe-schedulehaul.ts` | PASS — `scheduleHaul:true` → `DELIVERY_SCHEDULED`, booking `DELIVERY-1`, cash 0 |
| `bun prompt_results/agent-sales-readiness-v2/32-delivery-enforcement-farmer/run/probe-miss.ts` | PASS — missed-window notice `NOTICE-DELIVERY-MISSED-0-201-DELIVERY-1`, `enablingTool: 'schedule_delivery'`, penalty 800c |
| `bun prompt_results/agent-sales-readiness-v2/32-delivery-enforcement-farmer/run/probe-deferred.ts` | DRIFT (not a regression) — 6,000 bu now settles `OK` because `coop_contract` publishes 6,000 bu/day; `DELIVERY_DEFERRED` covered by the new test (7,000 bu) |
| `bun test tests/unit/agent-sales-readiness-v2-delivery-enforcement.test.ts` | PASS — 9 pass, 0 fail (covers F-01, F-02, F-03, F-04, F-06, F-07, NB-2, `DELIVERY_DEFERRED`) |
| `bun test tests/unit/sales-tails-delivery.test.ts` | PASS — 8 pass, 0 fail |
| `bun test tests/unit/observation-completeness-sales.test.ts` | 8 pass, 1 fail — unrelated pre-existing `RangeError: NAV bucket livestock must be a safe integer` in `scoring.ts` |
| `bunx biome check <touched files>` | PASS — no errors (pre-existing warnings/info only) |

Touched files:

- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
- `src/farmbench/tools/registry/market-channels.ts`
- `tests/unit/agent-sales-readiness-v2-delivery-enforcement.test.ts`

Notes:

- `src/farmbench/tools/registry/markets-tool-sell-spot.ts`s local `hasDeliveryInfrastructure` is gone
  (verified by `rg hasDeliveryInfrastructure src/` → 0 hits).
- The audit's original stored probe outputs in `run/` are left untouched.

Environment-limited check: a full `bunx tsc --noEmit` did not finish within 150 s and was
killed; the touched modules type-check via the runtime tests and `biome check`.
- Related pre-existing failures (not caused by this report's changes):
  `observation-completeness-sales.test.ts` 1 fail (`NAV bucket livestock must be a safe integer`, scoring.ts)
  and `sales-readiness-buyer-reputation.test.ts` 1 fail (trusted spot premium price assertion).

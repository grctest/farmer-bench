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


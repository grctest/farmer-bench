# Stage 5 — Effect on persisted state

**Verdict: Fully functional.** The 2 kg/head feed draw is real and mutates inventory + herd reserves. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `AUTO_FEED_KG_PER_HEAD = 2` | `src/farmbench/engine/automation-effects.ts:36` | source-verified |
| `autoFeed` draws from FEED_PRODUCTS and tops `feedReserveKg` | `automation-effects.ts:66-128` | source-verified |
| No feed → `AUTOMATION_NO_FEED` note, no state change | `automation-effects.ts:94-104` | source-verified |
| `applyAutomationEffect('auto_feeder')` branch | `automation-effects.ts:513-515` | source-verified |

## Full trace

- **Public tool / exact schema.** Effect is internal to Night; no caller feed quantity.
- **Handler.** `scopedHerds` targets linked herd or all herds; `requiredKg = head*2`; consumes inventory lots in FEED_PRODUCTS order; sets `feedReserveKg += 2*head*deliveryShare` and `feedReserveValueCents` pro-rated.
- **Night caller.** `executeAutomationAsset` → `applyAutomationEffect`.
- **State + invariants.** Inventory lots reduced, zero lots filtered; herd reserves bounded non-negative.
- **Observation / alert.** `AUTOMATION_FEED_DELIVERED` / `AUTOMATION_NO_FEED` notes published.
- **Ledger / NAV.** Inventory value transferred to herd reserve; no cash mint.
- **Exact source symbols.** `autoFeed` `automation-effects.ts:66`; `AUTO_FEED_KG_PER_HEAD` `:36`; `applyAutomationEffect` `:507`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Effect mutates real inventory/herd state, not a notice — pass (contrast with security_camera/generator notice-only branches at `:528-549`).
- Downstream read `feedReserveKg` consumed by ration/health paths (`livestock-reserves.ts`, `livestock-tick.ts`). Pass.

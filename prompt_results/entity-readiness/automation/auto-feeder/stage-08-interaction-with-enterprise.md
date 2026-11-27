# Stage 8 — Interaction with the enterprise it serves

**Verdict: Mostly functional.** Control Night is inert; the delivered delta is consumed by herd feed reserves. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Control Night with no asset/power/input changes no state | `runNightAutomations` `automation.ts:374-640` (guards) | source-verified |
| Feeder mutates inventory −2 kg/head and herd reserve +2 kg/head | `automation-effects.ts:66-128` | source-verified |
| `feedReserveKg` consumed downstream | `engine/livestock-reserves.ts`, `engine/livestock-tick.ts` | source-verified |

## Full trace

- **Public tool / exact schema.** No direct tool; downstream reads are `get_herd_status`, ration status.
- **Handler.** Effect applies only with a bound, serviced, powered asset and feed inventory.
- **Night caller.** `runNightAutomations`.
- **State + invariants.** Reserve/inventory deltas persist across ticks.
- **Observation / alert.** Feed-delivered note names herd(s) and kg.
- **Ledger / NAV.** Inventory value transfers to herd reserve; no double count.
- **Exact source symbols.** `autoFeed` `automation-effects.ts:66`; `herdRationStatus` `livestock-ration.ts:1321`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- `scopedHerds` with no `linkedId` targets **all** herds, so an unbound feeder can draw feed for every herd on the farm. AF-04 (Medium) — document binding or require `linkedId` for feeders to avoid unintended inventory drain.
- Failed/unpowered feeder does not silently "serve" the herd: no note, no reserve delta. Pass.

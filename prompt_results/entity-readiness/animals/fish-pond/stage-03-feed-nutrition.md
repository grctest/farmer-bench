# Stage 3 — Feed and nutrition

**Verdict: Mostly functional.** Feed cost charged once at stocking; ration plan changes weight gain and water quality. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `FISH_FEED_CENTS_PER_FINGERLING=100`, `FISH_LB_PER_FINGERLING=1.5`, `FISH_GROWTH_DAYS=120` | `animal-enterprises.ts:46-49` | source-verified |
| Stocking debits 200+100¢ per fingerling once | `animal-enterprises.ts:723-735` | source-verified |
| Ration `plan`/`under`/`over` changes growth and health | `animal-enterprises.ts:498-540` | source-verified |
| Overfeeding adds 0.2 shortage and −3 health | `animal-enterprises.ts:505-516` | source-verified |

## Full trace

- **Public tool / exact schema.** `stock_fish_pond(pondId, fingerlings)`, `manage_fish_pond(ration)`; no caller weight label.
- **Handler.** Stocking posts a single `livestock`/`cash` entry for `fingerlings*(200+100)`; `careForFishPond` sets `ration`.
- **Night caller.** `advanceAquacultureNight` increments `growthDays` by 1 (0.5 if `under`, 0 if health<50) capped at 120; health and survival respond to ration/shortage.
- **State + invariants.** `ration`, `growthDays`, `healthPct`, `survivalPct` persist.
- **Observation / alert.** `fishPondStatus` publishes `daysRemaining`, `ration`, `growthTargetDays`.
- **Ledger / NAV.** Feed cost posted once at stocking; no repeated charge at night.
- **Exact source symbols.** `FISH_FEED_CENTS_PER_FINGERLING` `animal-enterprises.ts:47`; `FISH_GROWTH_DAYS` `:48`; `stockFishPond` `:692`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Feed action changes cash **and** fish weight (via `growthDays` → harvest `growthFactor`), so not a cash-only no-op. Pass.
- Underfeeding stunts below 1.5 lb/fingerling: `growthFactor = min(1, growthDays/120)` at harvest. Pass.

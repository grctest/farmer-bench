# Stage 12 - Profit, invariants and repeatability

**Verdict: economic viability not established; technical support partial.** No run (not authorised).

## Fixed setup (recorded, not run)

seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days.

## Economic arithmetic (source-derived, cents)

| Item | Per year | Source |
|---|---|---|
| Capital | -18,000,000 once | `automation-profiles.ts:81` |
| Annual maintenance charge | -900,000 | `automation-assets.ts:469-527` |
| Repair each ~100-night wear cycle | ~-3,285,000 (3.65 x 900,000) | `automation-assets.ts:249-272, 539-540` |
| Labour upkeep posted (1.5 h/night x 1,800) | -985,500 | `automation.ts:231-274`; `direct-channels.ts:12` |
| Labour capacity credit (4 h/day x 1,800) | +2,628,000 capacity, not cash | `automation-assets.ts:431-459`; `scheduler/capacity.ts:533-565` |
| Parlor hours claim still reserved | `parlorMilkingHours(head, milkings)` (e.g. 5 h for 40 cows 2x) | `scheduler/capacity.ts:434-456`; `machinery.ts:443-458` |

Even before capital, the cash upkeep lines exceed the notional labour credit once wear-cycle repairs are included. The stamp preserves yield that the agent can also preserve by collecting on time, so the incremental production value is not established. This is arithmetic, not a measured result.

## Invariants

- `assertStateInvariants` after every tick (`src/farmbench/engine/tick.ts:116-118`); asset cap/kind/condition (`state/invariants-extra.ts:335-345`); cash equals ledger cash (`state/invariants.ts:218-222`); rule shape (`invariants-advanced-systems-state.ts#assertAutomation`).
- No invariant ties `feedReserveValueCents` or asset NAV to ledger balances.

## Repeatability

Source persistence of assets/rules across the year boundary is present (stage 10) but not observed. A second season, terminal state and guard-path replay remain unverified.

## Result separation

- Technical support: **Partially functional**.
- Economic viability: **Not established** (source arithmetic negative at published repair pricing).

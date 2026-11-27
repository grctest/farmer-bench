# Stage 7: Profit and repeatability — fuel-logistics farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially repeatable**; economic viability **Not verifiable**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Multiple refill/delivery/burn cycles | unique ids `FUEL-${machineId}-${clock.ticks}` `machinery-logistics.ts:912`, `FUEL-LOT-${ticks}-${machineId}` `:916` | source-verified | pass |
| Dry-tank recovery | `refuel` pump/yard paths; stall notice names enabling tool `machinery-system.ts:1434` | source-verified | pass |
| Fuel/prepaid/NAV | `prepaid_expenses` `scoring.ts:586,618`; inventory lots; ledger once | source-verified | pass |
| Fixed-seed 365-day run | no probe | not re-probed | cannot claim |

## Complete trace
- **Persistence**: scheduled orders clear at delivery; lots persist; year-boundary delivery horizon guard `:979-989`.

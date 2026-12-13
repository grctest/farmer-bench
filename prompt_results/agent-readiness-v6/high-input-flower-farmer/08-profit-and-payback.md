# Stage 8 - Profit and payback

Persona: high-input premium flower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Costs and revenue post to one ledger | source-verified | `src/farmbench/engine/ledger.ts#postLedgerEntry` | Balanced double entry |
| NAV includes structures and inventory | source-verified | `src/farmbench/engine/state/nav.ts#detailedNavSync`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | Structures, inventory, liabilities |
| Flower enterprise budget aggregates the cost stack | source-verified | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` | Labour, cooler, packing, cull loss with posting provenance |
| Cooler energy is charged nightly | source-verified | `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BASE_ENERGY_CENTS_PER_DAY` | 900 + 200 cents/day |
| Year boundary is handled | source-visible | `src/farmbench/engine/crop-zones.ts#assertFlowerCutRolloverReplay` | Cut-cycle replay pinned at day 365/730 |
| Payback evidence | not established | - | Requires a fixed-seed 365-day dispatcher run; none run |

## Trace

- Public tool/action + schema: scoring at year end; `get_nav_breakdown`, finance reports.
- Registration/availability: observe/finance reads.
- Handler: scoring reads the ledger and NAV projections.
- Engine mutation: none on read; Night posts settlement.
- Scheduler/Night: finance Night composer + `runNightDomainPasses`.
- Persisted state/invariants: ledger, inventory, structures; `assertStateInvariants`.
- Observation/alert: financial report, cash-flow projection.
- Ledger/NAV: terminal NAV and forced-liquidation mark.
- Repeatability: second protected cycle across the year boundary.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes by design. Economical: **not verified**.

Stage verdict: technically supported; payback not claimed. Source arithmetic shows a capital-heavy build (6,000,000c/ac greenhouse + 400,000c cooler + 900+200c/night before transplants, irrigation and pollination), so profitability is plausible only at high premium bunch volume and cannot be asserted from source.

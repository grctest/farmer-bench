# Stage 3 — Capital timing — tax-aware farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `buy_machine`, `sell_machine`, `sell_structure`, `buy_land`, `sell_land`, `order_input` | M/A/E, cost/quantity/id args | machinery/structures/leases/inputs registries | basis recorded once via `recordPurchaseBasis`; prepaid caps and cash posting | depreciation at Night | rejected purchase leaves no basis/ledger residue | source-verified |

## Complete trace

Asset identity, cost and tax basis persist once; `buyMachine` → `recordPurchaseBasis` (`equipment-acquisition.ts:65`) and Night depreciation (`financial-lifecycle.ts:393-394`) are live. Prepaid input caps are enforced and rejected purchases roll back. No blocker.

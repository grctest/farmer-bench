# Stage 13: Profit, invariants and repeatability

**Stage verdict: Not verifiable** — evidence class **source-verified** for wiring; no runtime probe and no seed was executed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all build/hold/decay/sale/cost tools are registered and provider-visible |
| Reachable | PARTIAL | wire-level refusals misclassified; enabling hints misroute |
| Executed | NOT VERIFIED | no fixed-seed 365-day dispatcher run was performed |
| Effective | PARTIAL | state/ledger arithmetic is source-derivable but not observed end to end |
| Observable and recoverable | PARTIAL | see stage 10 |
| Settled and durable | PARTIAL | once keys and absolute ordinals are source-verified; NAV double count/stale asset remain |
| Repeatable and economical | NOT VERIFIED | no second season was run; no profitability claim is made |

## Trace / reconciliation (published constants only, source-verified)

- **Capital:** 400,000c build debit; full-condition resale basis 500,000c; repair cost 60,000c (15 % of capital); due day 150.
- **Operating:** at 3.5 °C / 92.5 % RH, energy = `round(900 × 1.65) = 1,485c/day`, handling = `round(200 × 1.125) = 225c/day`, total 1,710c/night. A failed/empty cooler still posts this today (FC3-COST-ALWAYS).
- **Decay/grade economics:** a held lot decays at `decayPerDay = 1 × spoilageFactor`; an unheld/warm lot uses 24 °C/55 % RH → ≈ 4.75 per day. Grade haircuts are 0 / 8 % / 22 % / 65 % for florist_a/b/c/cull; an A bunch at 650–900c loses 52–72c per grade step. Capacity is 2,400 bunches.
- **Resale:** condition-scaled 500,000c gross less 3 % commission and 15,000c transport; NAV currently also adds 400,000c registration basis (FC3-NAV-DOUBLE-COUNT), so a build appears to add 900,000c of asset value for 400,000c cash.
- **Profitability:** the arithmetic above is *not* a profitability result. No fixed-seed run reconciled 365 nights of 1,710c energy/handling, repair events, cull losses and florist revenue against grade preservation, and no scripted reference profit was accepted as evidence (F-C6 carried forward).
- **Repeatability:** `lastFlowerDecayOrdinal` and `flower-cooler-operating:<id>:<year>:<day>` once keys are absolute year/day ordinals, so load, setpoints, condition and decay memory are structurally persistent across ticks, phases and the year boundary (source-verified). A second season was not executed.
- **Invariants:** `assertStateInvariants` runs after every validated tick (`runTick` line ~117) and validates ledger cash, structure references and occupancy; structure-level setpoint fields are unbounded (FC3-INVARIANT-GAP) and a structure-less infrastructure asset is not rejected (FC3-STALE-ASSET-AFTER-SALE).

## Entity-specific checks

- Fixed-seed 365-day reconciliation: **not performed** (operator forbids tests/probes).
- Second season load/setpoint/condition/decay persistence: **structural evidence only**.
- Technical support vs economic viability: reported separately — technical support partial with one Critical and six High findings; economic viability not verifiable.

## Findings

- FC3-COST-ALWAYS (Medium), FC3-NAV-DOUBLE-COUNT (High), FC3-STALE-ASSET-AFTER-SALE (High), FC3-INVARIANT-GAP (Low), F-C6 economic caveat (unevidenced). See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).

# Seedbed and plant-population farmer — audit index (57)

**Verdict: Partially functional.** Technical support: **Partially supported (source-verified)** — population/seedbed/downforce factors are live in planting settlement with real saturation input, but `targetPopulationPerAcre` is compared against raw catalog-rate units (not seeds/plants per acre) for bu/lb-rate crops, producing a large spurious penalty for correct use. Economic viability: **Not established** — no probe run; committed reference (committed-artifact) is a different driver, unprofitable seeds 1–3.

Frame: `--seed 1` notional, single ruleset, 365-day horizon, runtime **not re-probed**.

| # | Stage | Verdict |
|---|---|---|
| 1 | [01-orientation.md](01-orientation.md) | Partial — SP-01 open in `get_field_status` (no persisted target) |
| 2 | [02-populations.md](02-populations.md) | Partial/High defect — units mismatch in seedbed population factor |
| 3 | [03-seedbed-and-downforce.md](03-seedbed-and-downforce.md) | Partial — SP-02 half-resolved: hard blocks when plate/meter supplied, bypass by omission |
| 4 | [04-planting-settlement.md](04-planting-settlement.md) | Partial — auto-bind live, seed charged at bind only |
| 5 | [05-early-threats.md](05-early-threats.md) | Functional (source) — frost/crusting live at Night, replant gated |
| 6 | [06-stand-value.md](06-stand-value.md) | Partial — NAV reflects establishment factors; queued orders carry no phantom value |
| 7 | [07-profit.md](07-profit.md) | Not established economically |

Top findings: SP-57-U1 units bug (High), SP-01 (Medium, still open), SP-02 omission bypass (Medium), SP-03 resolved (historical prompt note confirmed: `crustingStandFactor` deprecated delegating to `crustingEmergenceLossFraction`).

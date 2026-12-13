# Bin-and-silo steward farmer - agent readiness audit

**Overall verdict: Partially functional**

- **Technical result:** Storage conditioning is implemented in source: bin prep with freshness and bait multipliers, capacity-checked intake with a moisture/handling mixing gate, aeration bounded by engine-owned airflow and fan cost, wet-holding clocks, silo-heating predicates, failed-bin spoilage multipliers, and a Night shrink writer that posts to the ledger. Two Medium gaps were established: the `move` path skips the mixing gate that `store_grain` enforces, and the paid pest-bait action never refreshes the `binBaited` flag the prep multiplier reads.
- **Economic result:** **Not verifiable.** No fixed-seed 365-day run was executed, so repeated storage cycles with shrink, dockage and grade aging are unmeasured.

## Audit setup

| Item | Value |
| --- | --- |
| Project | /workspace/farmer-bench |
| Seed | 42 (recorded; no run executed) |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | default single-mode run (1 m zones/grid, individual livestock detail, standard difficulty) |
| Horizon | 365 days |
| Runtime | **not re-probed** |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**.

## Index

| Document | Content |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Storage/infrastructure/safety readouts |
| [02-preparation.md](02-preparation.md) | `prep_bin` and prep multipliers |
| [03-intake.md](03-intake.md) | `store_grain`, `move`, capacity and mixing |
| [04-holding.md](04-holding.md) | Aeration, equilibrium, wet-holding, heating |
| [05-failure-interaction.md](05-failure-interaction.md) | Failed bins, Night shrink, repair |
| [06-quality-aging.md](06-quality-aging.md) | Stored-crop aging and settlement grade |
| [07-profit.md](07-profit.md) | Sale outlets, shrink, dockage, cash, NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | What was and was not verified |

## Finding summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 2 |

## Prior-audit status

- H-42-1 (caller-controlled aeration cost) is re-checked: `aerateStorage` passes the rule-owned `AERATION_FAN_COST_CENTS_PER_HOUR` and echoes caller air/rate args as ignored (`storage.ts:1698-1741`). Treated as resolved.
- M-42-2 (heating shrink): the Night storage path prices prep, failed-asset and mixing multipliers into one shrink (`market-system.ts:627-650`). No double write was found in this pass.
- M-42-3: partially reproduces. The prep multiplier keys only on the prep stamp and `binBaited` (`storage-logistics.ts:687-717`); the paid `bait` action updates a different stamp (`lastPestBait*`, `:572-582`) and never sets `binBaited`. Reported as BIN-02.

# Prompt: The mycotoxin-phi-downgrade farmer

Runtime + source audit for `prompts/sales-prompts/15-mycotoxin-phi-downgrade-farmer.md`, executed on 2026-12-28 against the current tree with fixed seed `--seed 1`.

## Overall verdict

**Working after implementation — every finding (F-01..F-08) is implemented and verified (see the "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md)).**

- **PHI and wet-held mycotoxin downgrades** stamp `harvestReport.phiViolated`, force `sample` grade and reach settlement cash and held NAV: a sample-grade lot is now marked down 15% in inventory NAV before sale (F-04); whole-field and zoned PHI harvests share the same sample-grade + `spray_label` violation policy (F-05); the drought outlet advisory quotes the effective settlement grade (F-06).
- **Residue failure is reachable for lawful traceable lots:** `run_residue_test` no longer hardcodes `withdrawalActive: false` and no longer refuses an active-withdrawal screen; a treated herd's lot can fail at 65% risk, persist the failure and later drive `RESIDUE_REJECTED` with the once-only fine and buyer-standing dock (F-01).
- **Observation and read tools expose the state:** `get_observation.sales.saleableLots` ranks harvested/downgraded lots ahead of inert consumables and publishes `saleableLotsDropped` + `inventoryLookupTool` (F-02); `get_food_safety_status` publishes a `grainLots` block with settled grade and `phiViolated` (F-07).
- **Traceability docs match behavior:** `lat.md/compliance-trade.md` now states the implemented scope (residue-tested animal, processed and alternate-outlet sales are gated; primary grain spot sales relax the per-lot lineage check) (F-03).
- **Blocker (unchanged):** a full 1,460-tick dispatcher season is infeasible in this environment — measured `advance_one_day` is ~15.3 s/day (~1.5 hours for 365 days). A seed-1 dispatcher state-transition harness plus a 24-hour live wet-clock tick and a 365-night detection sweep were used instead and are disclosed in [08-settlement-and-evidence.md](08-settlement-and-evidence.md).

## Original audit verdict (pre-fix, 2026-12-28, kept as evidence)

**Partially working — PHI and wet-held mycotoxin downgrades are live and reach settlement cash and NAV, but the residue-failure and grain-traceability gates are effectively dead, and the primary observation hides the affected lot.**

- **Works:** a PHI breach stamps `harvestReport.phiViolated`, forces the lot to `sample` grade and records a `spray_label` violation (seed-1 probe: cash −495,558c on 7,200 bu; NAV delta −494,765c); wet holding raises `mycotoxinRiskIndex` ≥ 50 and caps grade at `sample` with the 15% `GRADE_DISCOUNTS` haircut (plus shrink/drying, −125,093c on 1,000 bu); caller-supplied prices are rejected; the canonical grade table is one identity-checked object.
- **Broken / misleading:** the residue-lab failure path is unreachable for lawful saleable lots (withdrawal is blocked before the screen and the screen hardcodes `withdrawalActive: false`); grain traceability is not enforced at `sell_spot` despite the docs claiming crop sales are gated; `get_observation.sales.saleableLots` slices to the first four lots sorted by id, so a freshly harvested sample-grade lot disappears from the main observation; `sample` grade does not move a held lot's book NAV until sale.
- **Blocker:** a full 1,460-tick dispatcher season is infeasible in this environment — measured `advance_one_day` is ~15.3 s/day (~1.5 hours for 365 days). A seed-1 dispatcher state-transition harness plus a 24-hour live wet-clock tick and a 365-night detection sweep were used instead and are disclosed in [08-settlement-and-evidence.md](08-settlement-and-evidence.md).

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-phi-breach.md](02-phi-breach.md)
- [03-mycotoxin-risk.md](03-mycotoxin-risk.md)
- [04-grade-downgrade.md](04-grade-downgrade.md)
- [05-traceability.md](05-traceability.md)
- [06-residue-test.md](06-residue-test.md)
- [07-avoidance-payoff.md](07-avoidance-payoff.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Evidence classes

- `source-verified` — file/symbol existence and live-caller chain trace.
- `runtime-probed` — fixed-seed `--seed 1` dispatcher/engine probes recorded in [verification.md](verification.md).

No tests, source files, catalogs, config or `lat.md/` documents were modified. `prior/` and `probes/` (absent in this folder) were not touched.

# Prompt: The mixed flower + oilseed sunflower farmer (bunches and pounds)

Static, source-first audit for `prompts/scenario-prompts/95-mixed-flower-oilseed-farmer.md`.
Re-derived from the current `src/` and `lat.md/` tree on 2026-12-29.

## Audit header (recorded for every evidence matrix)

- Seed: not run (no runtime probe). Target seed if probed: `--seed 1`.
- Ruleset: `standard`.
- Opening scenario: canonical opening (`src/farmbench/engine/scenario.ts`) — one leased 40-acre field `F-001` with two realism strip zones (`Z-01`, `Z-02`), 60-head layer herd `H-001`, $100,000 cash, $50,000 operating line, standard machinery and structures.
- Active domains at opening: `farm`, `livestock`, `machinery`, `storage` (`activeDomains`).
- Horizon: 365 crop days / 1,460 ticks / 4 phases per day.
- Runtime probe: **not performed**. No live model provider was invoked. All claims below are source-derived unless labelled otherwise.

## Verdict

**Implemented and verified (source and targeted regression tests)** — all nine findings (MXF-01..MXF-09) are closed.

- Technical support: the mixed cut-flower + oilseed-sunflower loop is supported end-to-end at source for separate IDs, units, channels, shared field/rotation and shared labour. This pass closed the remaining gaps: a separate flower NAV line, bunch-denominated crop plans, `FL-` zoned flower lots, direct flower buyers in `get_market_offers`, a live `flowerLotMassPathRefusal` caller, cooler hints pointing at `sell_direct`, production `detailedNavSync` wiring, zoned flower yield parity, and flowering-hot-day grade input.
- Economic result: **not established by a full fixed-seed season run**; source arithmetic and targeted regression tests prove the corrected contracts, not a 365-day terminal trajectory.
- Verification: 11 new regression tests in `tests/unit/agent-readiness-v6-mixed-flower-oilseed-farmer.test.ts` plus the existing flower suites pass; see [verification.md](verification.md).

## Findings at a glance (post-remediation)

| Id | Severity | Finding | Status |
|---|---|---|---|
| MXF-01 | Medium | No separate flower enterprise NAV line (`computeNav` / `computeDetailedNav`; MX-07 still open) | Implemented and verified (flower bucket in `computeNav`; regression test) |
| MXF-02 | Medium | `record_crop_plan` rejects flower crops with `NON_BUSHEL_LOT_CODE`; no bunch-denominated crop plan | Implemented and verified (bunch `unit` + bunch fields in `crop-plan.ts`, tool schema/docs) |
| MXF-03 | Medium | Zoned flower harvest lots use `L-…-cutN`, not the `FL-` prefix (opening fields always have zones) | Implemented and verified (`FL-` zoned lot id in `harvestZone`) |
| MXF-04 | Medium | `get_market_offers` filters out direct channels, so flower crops list no buyers | Implemented and verified (flower direct buyers + `directChannels` with capacity; oilseed unchanged) |
| MXF-05 | Low | `flowerLotMassPathRefusal` has zero callers | Implemented and verified (wired into drying/aeration; `FLOWER_BUNCH_ONLY` registered) |
| MXF-06 | Low | `flowerCoolerCapacityGate`/`flower_unit` alert point at `sell_product` instead of `sell_direct` | Implemented and verified (both point at `sell_direct`; regression test) |
| MXF-07 | Low | `detailedNavSync` has no production caller (tests only) | Implemented and verified (`get_nav_breakdown` calls it; regression test) |
| MXF-08 | Low | Zoned flower yield applies a 0.97 harvest efficiency; whole-field flower harvest does not | Implemented and verified (flower efficiency 1.0; grain keeps 0.97) |
| MXF-09 | Medium | Flower `evaluateFlowerQuality` never receives persisted `floweringHotDays`, so the flower heat rule never alters florist grade (AUD-02 residual) | Implemented and verified (`harvestQualityOverlay` passes `floweringHotDays`; regression test) |

Full detail, symbol-level fixes and regression evidence: [findings-and-fixes.md](findings-and-fixes.md).

## Pre-remediation snapshot (original audit, 2026-12-29)

The original static audit below is preserved verbatim as evidence of the pre-remediation state; its statuses are superseded by the post-remediation table above.

**Partially functional** — source-only verification; runtime behaviour was not re-probed. The remaining gaps were localised (no separate flower NAV line, no bunch-denominated crop plan, zoned flower lots reuse the `L-` prefix, `get_market_offers` hides direct buyers, a dead mass-path helper, cooler hint drift, and the flower grade overlay ignores flowering-heat days).

| Id | Severity | Finding (pre-remediation) |
|---|---|---|
| MXF-01 | Medium | No separate flower enterprise NAV line (`computeNav` / `computeDetailedNav`; MX-07 still open) |
| MXF-02 | Medium | `record_crop_plan` rejects flower crops with `NON_BUSHEL_LOT_CODE`; no bunch-denominated crop plan |
| MXF-03 | Medium | Zoned flower harvest lots use `L-…-cutN`, not the `FL-` prefix (opening fields always have zones) |
| MXF-04 | Medium | `get_market_offers` filters out direct channels, so flower crops list no buyers |
| MXF-05 | Low | `flowerLotMassPathRefusal` has zero callers |
| MXF-06 | Low | `flowerCoolerCapacityGate`/`flower_unit` alert point at `sell_product` instead of `sell_direct` |
| MXF-07 | Low | `detailedNavSync` has no production caller (tests only) |
| MXF-08 | Low | Zoned flower yield applies a 0.97 harvest efficiency; whole-field flower harvest does not |
| MXF-09 | Medium | Flower `evaluateFlowerQuality` never receives persisted `floweringHotDays`, so the flower heat rule never alters florist grade (AUD-02 residual) |

## Evidence classes

- `source-verified` — read directly in the current tree by this pass.
- `committed-artifact` — date-stamped artifact in the repo (none relied on for current status).
- `runtime-probed` — none in this pass.
- `historical` — prior audit notes; used only as leads.

## Report contents

- [verification.md](verification.md) — source-anchor verification and evidence-class ledger
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with symbol-level fixes and positive/negative regression scenarios
- [01-orientation.md](01-orientation.md) — field, variety, market and observation discovery
- [02-separate-ids.md](02-separate-ids.md) — crop, stand, and lot identity separation
- [03-shared-field-rotation.md](03-shared-field-rotation.md) — crop plan, field history and rotation
- [04-shared-labor-scheduling.md](04-shared-labor-scheduling.md) — shared crew, scheduler and work-order binding
- [05-bunch-vs-pound-inventory.md](05-bunch-vs-pound-inventory.md) — bunch vs pound inventory and unit gates
- [06-channel-separation.md](06-channel-separation.md) — florist direct vs elevator/specialty channels
- [07-profit-allocation.md](07-profit-allocation.md) — enterprise reconciliation, ledger and NAV
- [08-repeatability.md](08-repeatability.md) — repeat cuts, season rollover and invariants


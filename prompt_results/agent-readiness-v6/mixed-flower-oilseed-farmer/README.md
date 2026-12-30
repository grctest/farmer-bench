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

**Partially functional** — source-only verification; runtime behaviour was not re-probed.

- Technical support: the mixed cut-flower + oilseed-sunflower loop is supported end-to-end at source for separate IDs, units, channels, shared field/rotation and shared labour. The remaining gaps are localised (no separate flower NAV line, no bunch-denominated crop plan, zoned flower lots reuse the `L-` prefix, `get_market_offers` hides direct buyers, a dead mass-path helper, cooler hint drift, and the flower grade overlay ignores flowering-heat days).
- Economic result: **not established**. Source arithmetic cannot prove a fixed-seed 365-day run profits or reaches terminal state without a dispatcher probe.

## Findings at a glance

| Id | Severity | Finding |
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

Full detail, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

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


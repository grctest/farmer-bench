# High-input premium flower farmer — agentic readiness audit

**Implementation status (2026-12-31):** all 14 findings (F-01..F-14) are implemented and verified against the current tree. The flower enterprise now covers the full advertised high-input loop: transplant batch consumption on queued activation, full-field transplant capacity, scalable protected cover with per-acre capital/energy, persisted florist grade promotion at the grading bench, cumulative specialty commitments with over-delivery caps, delivery-year/window gates, buyer standing and shared demand headroom, recalibrated cut cadence, cooler-sized harvest splitting, a full high-input enterprise cost stack, and the missing profit levers. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md).

## Current verdict

**Implemented and verified** (source change + regression suite).

- **Technical support:** Implemented and verified. The flower crop ids, grade ladder, pollination inputs, protected-climate loop, postharvest line, cooler, direct channel, specialty contract, observation, ledger, and NAV paths are wired; the operational gates that previously failed are closed (queued transplant activation, field-scale transplant capacity, covered footprint, grade promotion, cumulative specialty commitment, cut cadence, cooler capacity, delivery-year/window, standing/demand headroom, full budget, levers).
- **Economic result:** The enterprise budget now includes the high-input cost stack; payback still requires a full fixed-seed run and is not claimed here (the original note about scale and capital tension is preserved in the pre-remediation snapshot).

## Current-state stage summary (post-remediation)

| Stage | Verdict | Decisive result | Evidence |
|---|---|---|---|
| 01 Orientation | Functional | Orientation tools expose covered area, greenhouse humidity, flower cut counters, pollination state and the missing high-input levers. | source + `F-11` tests |
| 02 Transplants | Functional | Queued activation consumes the batch and stamps the establishment bonus; the cell cap covers the opening field at commercial density; response publishes effective plantable acres. | source + `F-01`, `F-02` tests |
| 03 Protection and climate | Functional | Protected structures accept a covered-acre footprint (default 1 acre), accumulate non-overlapping blocks to the field acreage, and scale capital/energy/benefit by covered share. | source + `F-03` tests |
| 04 Irrigation and fertility | Functional | Irrigation/fertigation use real work orders, charges, soil water, and nutrients; the lever catalog now names the pivot/water path. | source + `F-11` test |
| 05 Bloom pollination | Functional | Flower ids are in `CROP_POLLINATION`; hive density, bloom activity and bloom-spray risk reach yield/quality; `assess_hive_siting` schema admits its custom arguments. | source + `F-12` test |
| 06 Cutting and grading | Functional | Repeated cuts reach the catalog expected count at calibrated GDD; the grading bench persists a promoted florist grade when the lot's own quality meets the threshold. | source + `F-04`, `F-06` tests |
| 07 Cooling and contracts | Functional | Cooler capacity splits large harvests into cooler-sized lots; specialty contracts enforce cumulative delivery, over-delivery caps, delivery-year/window, buyer standing and shared demand headroom. | source + `F-05`, `F-07`, `F-08`, `F-09` tests |
| 08 Profit and payback | Budget complete | Enterprise budget carries the full high-input cost stack (transplants, protected capital/energy, irrigation, pollination, grading line, cutter); unified margin uses those costs. | source + `F-10` test |


---

## Pre-remediation audit snapshot (2026-12-29)

_The original audit evidence below is preserved verbatim._

Source-first audit for `prompts/scenario-prompts/94-high-input-flower-farmer.md`, re-derived on 2026-12-29 from the current tree. The audit covers the protected, irrigated, pollinated, repeatedly cut, cold-chained, florist-contracted flower strategy only.

## Audit header

- **Seed:** `--seed 1` recorded for the 365-day target run; not executed.
- **Ruleset:** `realism_v1`.
- **Opening scenario/state:** canonical opening farm — 40-acre Home place lease, two 20-acre field zones, $100,000 starting cash, standard opening fleet, opening layer flock, farm/machinery/storage domains, no apiary, no protected structure, and no flower cooler.
- **Horizon:** 365 crop days (four phases per day); terminal year boundary and second-cycle behavior were inspected from source.
- **Runtime probe:** none. No fixed-seed public-dispatcher probe, `bun test`, full check chain, or live model provider was run. Runtime behavior is marked **not re-probed** throughout.
- **Evidence classes:** **source-verified** (static current source and source-derived arithmetic), **committed-artifact** (not used as proof here), **runtime-probed** (none), **historical** (prior finding IDs only where needed as leads).

### Pre-remediation verdict (2026-12-29)

**Partially functional** (overall, source-verified only).

- **Technical support:** Partially functional. The flower crop ids, grade ladder, pollination inputs, protected-climate loop, postharvest line, cooler, direct channel, specialty contract, observation, ledger, and NAV paths exist, but several advertised operational gates fail: queued transplant activation breaks one-time batch consumption, the 20,000-cell transplant cap cannot populate the opened field at commercial flower density, one protected structure covers only 1 of 40 acres, the flower grading line never changes the persisted grade, and specialty-contract delivery/shortfall gates are inconsistent.
- **Economic result:** Not demonstrated. No 365-day fixed-seed run was performed, so no payback claim is made. Source-derived arithmetic already shows that the opening 40-acre field plus the published capital inputs cannot support the stated luxury input programme without materially reducing scale or taking an unevidenced workaround; see [08-profit-and-payback.md](08-profit-and-payback.md).

### Pre-remediation stage summary (2026-12-29)

| Stage | Verdict | Decisive result | Evidence class |
|---|---|---|---|
| 01 Orientation | Partially functional | Orientation tools expose covered area, greenhouse humidity, flower cut counters, and pollination state; profit levers omit several high-input enabling tools. | source-verified |
| 02 Transplants | Partially functional | Nursery batches and work-order planting exist, but queued activation leaves the batch unconsumed and the 20,000-cell cap is far below the opening-field target. | source-verified |
| 03 Protection and climate | Partially functional | Protected structures, greenhouse modes, energy, and climate faults exist; 1 acre of cover gives only 2.5% field coverage on the opening field. | source-verified |
| 04 Irrigation and fertility | Functional path present | Irrigation/fertigation use real work orders, charges, soil water, and nutrients; the opening fleet has no irrigation pivot. | source-verified |
| 05 Bloom pollination | Functional path present | Flower ids are in `CROP_POLLINATION`; hive density, bloom activity and bloom-spray risk reach yield/quality. `assess_hive_siting` loses its custom arguments at the schema boundary. | source-verified |
| 06 Cutting and grading | Partially functional | Repeated cuts use cut windows and persisted counters, but the expected 4-cut/3-cut cadence exceeds the calibrated GDD budget; grading does not upgrade flower grade. | source-verified |
| 07 Cooling and contracts | Partially functional | Cooler, direct florist outlet, demand settlement and specialty contract exist; whole-lot cooler capacity and contract volume/year gates are inconsistent. | source-verified |
| 08 Profit and payback | Not established | Enterprise budget omits capital inputs; source arithmetic shows material cost/scale mismatch. | source-verified |

## Key findings

- **F-01 (Critical):** `plant_transplants` queued path never consumes the batch; later work-order activation loses the establishment bonus and leaves the batch reusable.
- **F-02 (High):** `MAX_TRANSPLANT_CELLS=20,000` cannot populate a 40-acre cut-flower field at 45,000 plants/acre.
- **F-03 (High):** one protected structure covers 1 acre; on the 40-acre opening field it is only 2.5% covered and the capital/energy cost is disproportionate.
- **F-04 (High):** `flower_grading` preserves the old flower grade; its 15% book-value uplift does not reliably become cash at the premium florist outlets.
- **F-05 (High):** recurring florist specialty settlement computes shortfall per lot with no cumulative delivered quantity or over-delivery cap.
- **F-06 (High):** expected flower cut counts are not reachable within the cut windows at the engine's calibrated 12 GDD/day basis.
- **F-07 (High):** a 2,400-bunch cooler cannot hold a normal 20,000-cell cut-flower harvest lot, and `hold_flowers` is all-or-nothing.
- **F-08–F-11 (Medium):** next-year delivery windows are ignored; standing and demand gates differ by florist outlet; the enterprise budget omits major costs; profit levers omit high-input enabling tools.
- **F-12–F-14 (Low):** `assess_hive_siting` schema drift, observation/settlement greenhouse disease mismatch, and zero-caller `detailedNavSync`.

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-transplants.md](02-transplants.md)
- [03-protection-and-climate.md](03-protection-and-climate.md)
- [04-irrigation-and-fertility.md](04-irrigation-and-fertility.md)
- [05-bloom-pollination.md](05-bloom-pollination.md)
- [06-cutting-and-grading.md](06-cutting-and-grading.md)
- [07-cooling-and-florist-contracts.md](07-cooling-and-florist-contracts.md)
- [08-profit-and-payback.md](08-profit-and-payback.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

All non-test Markdown directly under `lat.md/`, root `README.md`, and `CHANGELOG.md` were read first. Reality was then re-derived from current source starting at `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, and `invokeTool`. No source, test, catalog, config, or `lat.md/` file was changed.

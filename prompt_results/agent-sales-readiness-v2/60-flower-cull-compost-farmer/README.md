# Prompt 60 — The flower-cull-compost farmer

Audit of `prompts/sales-prompts/60-flower-cull-compost-farmer.md` under one narrow lens:
unmarketable flowers are a grade-routing and disposal boundary, not a cash mint — cull
stems must route to compost or waste duties and never settle through a sale tool.
Re-derived from current source on 2026-12-30 with source tracing and fixed-seed
dispatcher probes.

## Implementation verdict (2026-12-31)

**Ready — the cull-versus-compost boundary is live and cash-honest.** Every finding
(F1–F10) is implemented and verified; the discovered Night notice/scheduled id collision
(D1) is fixed too. Cull flower bunches now have three live routes: the dedicated
`flower_cull` direct outlet (gate-satisfied, cull price, no cooler required), a compost
windrow through `manage_manure action=pile lotId=...` or `dispose_flower_lot facilityId=...`,
and a paid per-bunch disposal through `dispose_flower_lot`. Leaving a cull lot unmanaged
at the Night charges the `flower_cull` waste duty (6,000 c once per lot/crop-year) and a
5-point neighbour standing hit. Donation of a cull lot returns `UNSOUND_LOT` with
state unchanged, and the shared safety gate now reads both the stamped grade and the
flower-quality snapshot. `get_observation` quotes the real `flower_cull` price and
publishes waste, food-safety and flower-disposition readouts. The 60 counterfactual lens
is a real cut-flower cull lens, not a corn proxy. The literal 365-day season loop remains
environment-limited (see verification.md); the 1-day lens and all stage probes pass.

## Original audit verdict (2026-12-30, pre-implementation)

**Not ready — the cull-versus-compost boundary is a dead end.** The sound bouquet sale
path and the canonical grade ladder work, and a genuine `cull`-stamped lot cannot mint
cash. But there is **no live route from cull stems to compost or a waste duty**: the
advertised `flower_cull` channel is refused by the same food-safety gate that protects
human-consumption outlets, `buildCompostPile` only accepts herd manure, unmanaged cull
flowers cost neither cash nor standing, and a cull lot whose stamped grade is sound but
whose flower-quality snapshot is `cull` can still settle cash on that channel (mint
defect). The lane's reference counterfactual is a priced **corn** proxy, not a flower
cull mechanic.

| Check | Evidence class | Result |
|---|---|---|
| Canonical grade table (`GRADE_DISCOUNTS` includes florist ladder + `cull`) | source-verified | works — cull 0.65, unknown grade falls to 5% default |
| Sound flower sale (`sell_direct` → `florist_direct`, cooler-backed) | runtime-probed (seed 1) | works — cash +24,650 c net, inventory 100→50 |
| Forged price/grade inputs | runtime-probed (seed 1) | works — echoed in `ignoredArgs`, ledger unchanged |
| Genuine cull lot on `flower_cull` | runtime-probed (seed 1) | dead — `UNSOUND_LOT`, `payableCents: 0`, no disposal |
| Cull lot via `settledLotPriceCents` | source-verified + helper probe | prices cull at 227 c (65% haircut), not zero |
| Cull-snapshot lot with sound stamped label | runtime-probed (seed 1) | **mint defect** — settles 7,950 c via `flower_cull` |
| `buildCompostPile` from flower cull | runtime-probed (seed 1) | dead — only herd manure; extra lot args rejected |
| Waste duty for unmanaged cull flowers | runtime-probed (seed 1) | dead — no cash/standing hit, no `flower_cull` duty kind |
| Food-bank donation of cull lot | runtime-probed (seed 1) | no standing credit, but returns `OK` after paid disposal |
| Catalog/tool wiring | source-verified + runtime | `flower_cull` channel exists but gateSatisfied=false; no cull product/feedstock record |
| 365-day fixed-seed season | not run | gap — blocked by probe time budget; recorded in stage 8 |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-grade-routing.md](stage-2-grade-routing.md)
- [stage-3-no-cash-for-cull.md](stage-3-no-cash-for-cull.md)
- [stage-4-compost-boundary.md](stage-4-compost-boundary.md)
- [stage-5-waste-duty-gate.md](stage-5-waste-duty-gate.md)
- [stage-6-donation-boundary.md](stage-6-donation-boundary.md)
- [stage-7-catalog-and-tool-wiring.md](stage-7-catalog-and-tool-wiring.md)
- [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md)

## Method

- Evidence classes: `source-verified` (symbols, tables, caller chains) and
  `runtime-probed` (public dispatcher `invokeTool`, `--seed 1`, plus seed 2 direction
  check from the existing `probes/flower-probe4.ts`).
- Probe commands used:
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe.ts`
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe2.ts`
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe3.ts`
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe4.ts`
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe5.ts`
  - fresh fixed-seed probe (temporary, not in `probes/`): `bun /tmp/flower_audit_probe.ts`
  - grade-source edge probe: `bun /tmp/flower_gate_probe.ts`
  - observation read probe: `bun /tmp/obs_probe.ts`
- `probes/` and `prior/` were left untouched. No `src/`, tests, catalogs, config or
  `lat.md/` files were modified.
- The full 365-day season loop was not run (time-capped); this is recorded as a blocker
  in [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md).

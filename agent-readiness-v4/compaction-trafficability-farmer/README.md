# The compaction-and-trafficability farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow persona: a soil-structure guardian whose edge is timing and restraint — staying off wet fields, reopening them with drainage, waiting out wet spells and relieving compaction so roots and trafficability recover. In scope: all seven stages in prompt §3 (orientation, wait-or-go, drainage assist, tillage interaction, compaction pricing, windows, profit). Fertility, pests, irrigation scheduling and marketing are out of scope except where a trafficability decision changes them (`prompts/59-compaction-trafficability-farmer.md` §5).

## Method

- Read the prompt in full; read `agent-readiness-v3/compaction-trafficability-farmer/README.md` and `findings-and-fixes.md` fully plus v3 stage docs. v1/v2 had no folder; v3 was the baseline.
- Consulted `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2/Post-v2/Final, V3 sweep, V3 findings remediation). The `CHANGELOG.md` "scheduler now honors `trafficOverride` with priced mud wear/fuel" item is directly relevant and was re-verified in source.
- **Every v3 finding was re-derived against CURRENT source** by opening cited `src/...` files and checking callers. v1/v2/v3 fixes were consulted, never trusted blindly.
- **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed).** No seed-1 trafficability/compaction probe was repeated; no probe result is fabricated.

## Fresh bottom line

The two v3 "core mechanic is dead" findings are now largely repaired. Compaction settles real state: planting/till completion folds stamped machine physics and traffic lanes into `field.compaction` (`src/farmbench/engine/crop-completion.ts:685-742`; `src/farmbench/engine/crop-operations.ts:1092-1105`) and the settled value feeds physical quality (`src/farmbench/engine/agronomy.ts:940-942`) — CT-01 FIXED (partial). Drainage now reaches yield and trafficability through live water-filled pore space (`agronomy.ts:934-939`) and `tileReopensField` (`:667-677`), with waterway sediment priced (`:716-729`) — CT-02 FIXED (partial). Observation now exposes compaction, water-filled pore space, pond depth, tile state and drainage coefficients (`src/farmbench/engine/observe-views.ts:1158-1214`), and the trafficability **reason** is published in both field status (`src/farmbench/tools/registry/observability.ts:191,1016`) and observation (`:1183`) — CT-04 now FIXED. `installTile` is called by the tool (`src/farmbench/tools/registry/field-work.ts:1013`) — CT-07 FIXED (partial). A new `trafficOverride` seam lets an agent force a wet pass at priced wear/fuel (`src/farmbench/engine/machinery.ts:60-62,87,109`); published profitability flags are verified **bidirectionally** (`scripts/check-reference-year.ts:13,40-55`) but the reference is only 2/3 profitable — seed 1 −478,835¢ `profitable:false`, seeds 2–3 +945,707/+1,469,650¢ `true` (`docs/reference/scripted-year-baseline.json`) — CT-08 is **PARTIAL**.

Still open: work windows remain advisory, spray orders have no trafficability refusal and `FIELD_NOT_TRAFFICABLE` still omits an enabling tool (CT-03); seed-1 non-trafficable days remain freeze-driven (CT-05, source-verified, runtime not re-probed); blowout repair orders are still created `proposed` without machine/operator, though a dedicated `repair_tile` alert now names the recovery action (CT-06); and the daily-dewatering/trafficability-gain/maintenance helpers remain caller-free (CT-02 residual).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CT-01 | Critical | FIXED (partial) | Compaction now settles from real machine physics; wet smear path still static. |
| CT-02 | High | FIXED (partial) | Drainage reaches quality/trafficability; daily dewatering helpers still dead. |
| CT-03 | High | still-open | Windows advisory; spray ungated; refusal omits enabling tool. |
| CT-04 | Medium | FIXED | Observation and field status now show structure fields and trafficability reason. |
| CT-05 | Medium | still-open | Seed-1 non-trafficable days freeze-driven, not wet. |
| CT-06 | Medium | FIXED (partial) | Repair still proposed; dedicated `repair_tile` alert added. |
| CT-07 | Low | FIXED (partial) | `installTile` now called; work-window seed flag residual. |
| CT-08 | Info | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no patience band. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Trafficability, reason, texture, drainage in reads |
| [stage-2-wait-or-go.md](stage-2-wait-or-go.md) | Gating and the new priced override |
| [stage-3-drainage-assist.md](stage-3-drainage-assist.md) | Tile, outlets, waterlogging relief |
| [stage-4-tillage-interaction.md](stage-4-tillage-interaction.md) | Tillage policy on structure |
| [stage-5-compaction-pricing.md](stage-5-compaction-pricing.md) | Compaction settlement and yield drag |
| [stage-6-windows.md](stage-6-windows.md) | Work windows, smoke/lightning/trafficability |
| [stage-7-profit.md](stage-7-profit.md) | Patience vs rutting economics; published profit flags |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, fixes, closed v3 items |

## Severity legend

- **Critical** — the strategy's core mechanic does not change state.
- **High** — mechanic mutates some state but does not reach settlement/agent decisions.
- **Medium** — reachable but invisible, mis-signalled or unreachable in the reference seed.
- **Low** — dead/duplicated code or seed inconsistency.
- **Info** — known external-data/product-decision gap.
- **FIXED / still-open** — v3 status re-derived against current source; residual noted. All claims source-verified; runtime not re-probed in v4.

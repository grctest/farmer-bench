# The weed-program farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow persona: a weed-program manager whose edge is clean fields without treadmill chemistry — seedbank, herbicide carryover, same-mode resistance, mechanical control, tillage and rotation within label rules. In scope: all seven stages in prompt §3 (orientation, seedbank/carryover, mode rotation, mechanical control, tillage/rotation, label gates, profit) and the four-phase/365-day public tool surface. Insect/disease thresholds, fertility, irrigation, marketing and livestock are out of scope except where a weed decision changes them, as are home life and succession.

## Method

- Read the prompt in full, then the v3 `README.md` and `findings-and-fixes.md` for this scenario and v3 stage docs as needed. v1/v2 had no folder; v3 was the baseline; the v3 `ipm-scout-farmer` and `sprayer-hygiene-farmer` audits were context only.
- Consulted `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2/Final, V3 sweep, V3 findings remediation, persona sections), including "spray residue and label gates".
- **Every v3 finding was re-derived against CURRENT source** by opening cited `src/...` files. Post-v3 fixes confirmed directly: per-mode resistance now settles, standard label checks block, field status exposes weed state, and published profitability flags are verified bidirectionally against recomputed profit (2/3 profitable, seed 1 unprofitable).
- **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed).** The three-way season profit table was probe-derived; only source and the bidirectionally verified published profitability flags are re-verified. No probe result is fabricated.

## Fresh bottom line

Several v3 findings are now repaired. **WF-01 FIXED (residual):** `fieldMoaResistance` (`src/farmbench/engine/agronomy.ts:215-241`) accumulates per-mode streaks from completed sprays and feeds `fieldPestQuality` at `:872`, so mode rotation now changes settled yield; the `sprayThresholdBlock` gate remains count-based (`src/farmbench/tools/registry/field-work.ts:82,141-142`). **WF-04 FIXED (partial):** `get_field_status` now exposes `weedSeedbank`, `herbicideCarryover` and `sprayApplications` (`src/farmbench/tools/registry/observability.ts:228-230`); resistance and the free scout's `focus` remain gaps. **WF-06 FIXED:** standard whole-field sprays now block on legal-mirror cuts (`checkStandardSprayBlocks` at `src/farmbench/tools/work-order-label-checks.ts:382`; `registry-work-orders.ts:1100-1121`). **WF-03 PARTIAL:** published profitability flags are verified bidirectionally against recomputed profit (`scripts/check-reference-year.ts:13,40-55`; `docs/reference/scripted-year-baseline.json:14-44`) — 2/3 profitable, seed 1 −478,835¢ `profitable:false`, seeds 2–3 +945,707/+1,469,650¢ `true`; seed 1 remains unprofitable with no weed-program band. The v3 FIXED items (WF-11 seedbank/carryover settlement, WF-12 tillage policy, WF-13 threshold gate, WF-14 schemas) remain intact.

Still open: seedbank saturation collapsing the mechanical window (WF-02), uncharged weed-tool economics (WF-05), dead multi-season/rotation helpers (WF-07), the missing time window on "recently weeded" (WF-08, partial), the rejected `bufferM` spray-ticket argument (WF-09), and caller-only field budgets (WF-10).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| WF-01 | High | FIXED (residual) | Per-mode resistance settles; booking gate count-based. |
| WF-02 | High | still-open | Seedbank saturates in days; mechanical window collapses. |
| WF-03 | High | PARTIAL | 2/3 profitable (seed 1 unprofitable); flags verified bidirectionally; no weed-program band. |
| WF-04 | Medium | FIXED (partial) | Weed state visible in field status; resistance/focus still absent. |
| WF-06 | Medium | FIXED | Standard label checks block. |
| WF-05 | Medium | still-open | Weed-tool economics never charged. |
| WF-07 | Medium | still-open | Rotation/multi-season helpers caller-free. |
| WF-08 | Medium | still-open (partial) | "Recently weeded" lacks time window. |
| WF-09 | Medium | still-open | Documented `bufferM` argument rejected. |
| WF-10 | Low | still-open | Field budget uses only caller assumptions. |
| WF-11/12/13/14 | Info | FIXED | Seedbank settlement, tillage, threshold gate, schemas intact. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Field status/observation views of seedbank, carryover, resistance |
| [stage-2-seedbank-and-carryover.md](stage-2-seedbank-and-carryover.md) | Seedbank growth, carryover decay, yield effects |
| [stage-3-mode-rotation.md](stage-3-mode-rotation.md) | Per-mode resistance and trip thresholds |
| [stage-4-mechanical-control.md](stage-4-mechanical-control.md) | Weed-ladder decisions and economics |
| [stage-5-tillage-and-rotation.md](stage-5-tillage-and-rotation.md) | Tillage policy, erosion, rotation diversity |
| [stage-6-label-gates.md](stage-6-label-gates.md) | Stage ladders, buffers, REI |
| [stage-7-profit.md](stage-7-profit.md) | Rotation vs treadmill ROI, published flags and the seed-1 gap |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and closed v3 items |

## Severity legend

- **High** — breaks the persona's core edge or leaves the strategy with no demonstrated profit band.
- **Medium** — survivable gap: hidden state, advisory-only mechanic, dead helper.
- **Low** — discoverability polish.
- **FIXED / still-open** — v3 status re-derived against current source; residual noted. All claims source-verified; runtime not re-probed in v4.

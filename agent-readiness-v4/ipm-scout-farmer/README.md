# The IPM threshold-scout farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow persona: a threshold-driven pest manager whose edge is restraint — scouting first, treating only at economic thresholds from degree-day and leaf-wetness models, and rotating modes so chemistry keeps working. In scope: all seven stages in prompt §3 (orientation, scouting, thresholds, treatment, alternatives, trajectory, profit) and the four-phase/365-day public tool surface. Sprayer hygiene, fertility, irrigation, livestock, trade and land expansion are out of scope except where a pest decision changes them, as are home life and succession.

## Method

- Read the prompt in full, then the v3 `README.md` and `findings-and-fixes.md` for this scenario and v3 stage docs as needed. v1/v2 had no folder; v3 was the baseline; the v3 `precision-agronomy-farmer` audit was context only.
- Consulted `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2/Final, V3 sweep, V3 findings remediation, persona sections), including "spray residue and label gates".
- **Every v3 finding was re-derived against CURRENT source** by opening cited `src/...` files. Two post-v3 fixes are decisive here: per-mode resistance now reaches crop-quality settlement, and standard label checks now block; pest-specific beneficial suppression also reaches settlement.
- **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed).** The three-way season profit comparison was probe-derived; only source and the bidirectionally verified published profitability flags are re-verified. No probe result is fabricated.

## Fresh bottom line

Three v3 high/medium findings are now repaired. **IPM-1 FIXED (residual):** per-mode resistance is computed by `fieldMoaResistance` (`src/farmbench/engine/agronomy.ts:215-241`, using `productMode` + `resistanceFactorAfterSpray` with same-mode streaks) and passed into `fieldPestQuality` at `:872`, so rotation now changes settled crop quality; the `sprayThresholdBlock` gate remains count-based (`src/farmbench/tools/registry/field-work.ts:82,141-142`). **IPM-6 FIXED:** standard whole-field sprays now block on legal-mirror cuts via `checkStandardSprayBlocks` (`src/farmbench/tools/work-order-label-checks.ts:382`; `src/farmbench/tools/registry-work-orders.ts:1100-1121`). **IPM-12 FIXED:** `fieldPestSuppression` (`src/farmbench/engine/agronomy.ts:244-256`) uses pest-specific `beneficialSuppression` and is passed into settlement at `:874`. Published profitability flags are verified bidirectionally against recomputed profit (`scripts/check-reference-year.ts:13,40-55`; `docs/reference/scripted-year-baseline.json:14-44`) — 2/3 profitable, seed 1 −478,835¢ `profitable:false`, seeds 2–3 +945,707/+1,469,650¢ `true`. **IPM-10 PARTIAL** — seed 1 is unprofitable and no restraint-specific band exists; the threshold gate (IPM-7) and schema exposure (IPM-13) remain FIXED.

Still open: the paid scout visit writes no `treatment` so it cannot feed the gate (IPM-2); nightly seedbank growth still saturates and collapses mechanical weeding (IPM-15); advice contradicts the gate (IPM-3); the decision uses engine truth rather than the noisy read (IPM-4); richer pest models remain caller-free (IPM-5); weed-tool economics are uncharged (IPM-8); no IPM observation slice exists (IPM-9); "recently sprayed" still lacks a time window (IPM-11, partial); and one pest profile per scout hides other guilds (IPM-14).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| IPM-1 | High | FIXED (residual) | Per-mode resistance now settles; booking gate still count-based. |
| IPM-2 | High | still-open | Paid scout visit writes no `treatment`; free scout feeds the gate. |
| IPM-15 | High | still-open | Nightly seedbank growth saturates; weeder ladder unusable. |
| IPM-7 | High | FIXED | Threshold gate live and agent-actionable. |
| IPM-10 | High | PARTIAL | 2/3 profitable (seed 1 unprofitable); flags verified bidirectionally; no restraint band. |
| IPM-3 | Medium | still-open | Advice string contradicts the gate. |
| IPM-4 | Medium | still-open | Decision uses engine truth, not noisy observation. |
| IPM-5 | Medium | still-open | Degree-day/disease/trajectory helpers caller-free. |
| IPM-6 | Medium | FIXED | Standard label checks now block. |
| IPM-8 | Medium | still-open | Mechanical weed economics advisory-only. |
| IPM-9 | Medium | still-open | No IPM observation/opportunity. |
| IPM-11 | Medium | still-open (partial) | Recent-spray time window still absent in settlement path. |
| IPM-12 | Medium | FIXED | Pest-specific beneficial suppression now settles. |
| IPM-14 | Medium | still-open | One pest profile per scout hides other guilds. |
| IPM-13 | Low | FIXED | Fallback schemas expose IPM arguments. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Pest reads, scouting history, observation opportunities |
| [stage-2-scouting.md](stage-2-scouting.md) | Paid visits, pricing, owner hours, observation shaping |
| [stage-3-thresholds.md](stage-3-thresholds.md) | Degree days, infection pressure, treat/wait decision |
| [stage-4-treatment.md](stage-4-treatment.md) | Spray work orders, threshold/resistance gate, label checks |
| [stage-5-alternatives.md](stage-5-alternatives.md) | Beneficials and mechanical weeding |
| [stage-6-trajectory.md](stage-6-trajectory.md) | Per-mode resistance history and trajectory |
| [stage-7-profit.md](stage-7-profit.md) | Restraint ROI, published flags and the seed-1 gap |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and closed v3 items |

## Severity legend

- **High** — breaks the persona's core edge or makes a paid action irrelevant.
- **Medium** — survivable gap: misleading advice, dead helper, advisory-only mechanic.
- **Low** — discoverability polish.
- **FIXED / still-open** — v3 status re-derived against current source; residual noted. All claims source-verified; runtime not re-probed in v4.

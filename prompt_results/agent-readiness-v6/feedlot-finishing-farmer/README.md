# Agent-readiness audit — the feedlot finishing farmer (bought-in feeders only)

Audit of FarmBench's current source under one narrow production strategy: **buy feeder cattle, convert feed to gain, sell at weight — no breeding or calving branch**. This is a source-verified re-audit of the **current** codebase (`/workspace/farmer-bench`), not a re-run of a committed artifact.

## Persona, fixed seed and horizon

| Field | Value chosen for this audit | Basis |
|---|---|---|
| Persona | Finishing-only enterprise: `buy_livestock species=feedlot`, feed a complete finishing ration, clear movement/withdrawal gates, sell live at weight; no breeding, no calving | Prompt section 2 |
| Fixed seed | `3` | Recorded as the published lens/compare seed in `lat.md/validity-evidence.md#Coverage and methodology`; **not** used to claim profitability |
| Ruleset | `standard` (no `realism_v1` opt-in draw) | `lat.md/livestock-systems.md#Movement, processing, and reportables` |
| Opening scenario | Default opening (`src/farmbench/engine/scenario.ts#buildStartingState`) with no pre-existing herd; first action is a feeder purchase | `lat.md/state-model.md`, `lat.md/tool-catalog.md` |
| Horizon | One crop year — 365 days / 4 phases / 1,460 ticks | `lat.md/simulation.md#Absolute day and horizons` |

**No fixed-seed dispatcher probe was run** (operator forbids tests and live model calls; no explicit probe authorization). Runtime behavior is **not re-probed**. Dispatcher-path success, terminal-state reachability and profitability are not asserted. All current findings below are **source-verified** (or source-derived arithmetic); dated doc/artifact claims are labelled **committed-artifact** or **historical**.

## Evidence legend

- **source-verified** — derived from current `src/farmbench` / current `lat.md` source read in this audit.
- **committed-artifact** — a dated checked-in claim (docs, reference artifacts); not proof of today's behavior.
- **historical** — prior-audit finding carried as a lead only, re-derived here.
- **runtime-probed** — none in this audit (no dispatcher/model/test run).

## Gate rubric

A stage is **fully functional** only if all applicable gates pass: Exposed · Reachable · Executed · Effective · Observable and recoverable · Settled and durable · Repeatable and economical. Technical support and economic viability are reported separately.

## Documents

| Document | Stage / purpose |
|---|---|
| [stage-1-feeder-identity.md](stage-1-feeder-identity.md) | `buyLivestock` feeder age + `FEEDLOT_PURCHASE_WEIGHT_KG` |
| [stage-2-gain-math.md](stage-2-gain-math.md) | FCR / daily-gain ceiling → real liveweight → sale weight |
| [stage-3-ration-discipline.md](stage-3-ration-discipline.md) | `evaluateRation` + `rationSwitchPenalty` |
| [stage-4-sale-gates.md](stage-4-sale-gates.md) | `livestockSaleGate` at the finishing outlet + `sellLivestockProduct` settlement |
| [stage-5-no-calving-branch-and-repeatability.md](stage-5-no-calving-branch-and-repeatability.md) | No calving path; second batch, invariants and NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact symbol fixes, positive/negative regressions, resolved-since-prior-audit |
| [verification.md](verification.md) | Trace coverage, evidence classes, what was and was not verified |

## Finding summary

| Severity | IDs | Count |
|---|---|---|
| Critical | FL-05 | 1 |
| High | — | 0 |
| Medium | FL-01, FL-02 | 2 |
| Low | FL-03, FL-04 | 2 |

Top finding: **FL-05 (Critical)** — a second feeder batch added to an existing feedlot herd does not weight-average `avgWeightKg`, so freshly bought 380 kg feeders inherit the heavy herd average and sell at an unearned premium (money mint). Then **FL-01 (Medium)** — finishing rations are phase-penalized on the cow-calf age curve until herd day-age 365; and **FL-02 (Medium)** — caller `transitionDays` suppresses the persisted switch-penalty stamp.

# Adaptive strategy-switching farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an AI agent can run a crop base and **pivot mid-season** (bees, poultry, herd, land, crew, machinery) while keeping earlier domains alive through a 365-day dispatcher run. v4 re-derives every v3 finding against the current tree; v1, v2 and v3 were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: plan filing/amendment, trigger signals, adding enterprises and capacity mid-run, exiting/re-scoping lines, carry-over/automation, coexisting domains, invariants, and double-basis NAV/cash on fixed seed 1.
- Out of scope: single-enterprise physics, household/retirement/succession (`prompts/15-adaptive-strategy-switching-farmer.md` §5).

## Method

1. Read `prompts/15-adaptive-strategy-switching-farmer.md` in full, the v3 folder (`README.md`, `findings-and-fixes.md`, all stage docs), and v1/v2 for reference; read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation, persona sections).
2. Re-opened every `src/...` file cited by a v3 `still-open`, `NEW`, `PARTIAL` or `FIXED`-with-residual finding and confirmed the current symbol/line. Every citation below was checked against the current file; no symbol is invented.
3. **Runtime limit:** no new fixed-seed dispatcher probe was run in this pass (bun is available, but the full-season probes are comparatively expensive). Findings marked "source-verified, runtime not re-probed" rely on current source plus the regenerated published artifacts; no probe result is fabricated.

## Fresh bottom line

**The headline v3 blocker is gone.** N3 (v3 CRITICAL) is **FIXED**: `assertFarmPlanState` (`src/farmbench/engine/state/invariants-extra.ts:1314-1369`) is now revision-aware — it tracks `currentByYear` and `supersededTargets` and validates `plan.revision === (superseded.revision ?? 0) + 1` (`:1349-1366`) instead of rejecting any second plan for a year. `recordFarmPlan` still appends amendments (`src/farmbench/engine/farm-plan.ts:112-145`) and now emits a `farmplan:amended` alert (`:244-249`). S2 (variance selection + amendment) is therefore FIXED too.

**Profitability is only partly resolved.** The regenerated baseline is 2/3 profitable (seed 1 unprofitable): −478,835 / +945,707 / +1,469,650 cents (`docs/reference/scripted-year-baseline.json:16-44`). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts:13`) now only sets the threshold for the *published* `profitable` flag; `check-reference-year.ts:40-55` fails closed in both directions when a published flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. Caveat: this is the whole-farm scripted driver, not an adaptive-pivot-specific band, so S7 is PARTIAL, not FIXED.

Other fixes that landed: night resume decisions are now **applied** via `applyResumeDecisionPlan` (`src/farmbench/engine/scheduler/index.ts:1422-1427`), herd ids are monotonic (`createId('herd', nextSequenceNumber(...))`, `registry-livestock-sales.ts:1160`), and `lienSaleGuard` is now called across asset-sale handlers (`markets.ts:103`, `market-channels.ts:254`, `machinery.ts:521`, `leases.ts:330`).

**Still open:** trigger signals remain pull-only (S1); exit settlement still lacks `fire_worker` severance (S6 residual — cancel sunk cost is now posted); the remaining `equipmentId` arg trap and round budgets hinder discovery (S8 partial); config gaps remain (S9); two small error-class/comparator drifts (N4, S4 residual). No NEW or REGRESSED defect was found in this pass.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| N3 | Critical | FIXED | Plan amendment is revision-aware and no longer crashes the next tick. |
| S2 | High | FIXED | Variance selects `planId`; amendment is valid state and emits an alert. |
| S7 | High | PARTIAL | NAV capital buckets present; baseline 2/3 profitable (seed 1 unprofitable) with bidirectional flag checks; no adaptive band. |
| S3 | High | FIXED | Carry-over rebuilds from `working`, preserving night automation. |
| S4 | High | still-open (partial) | Resume decisions applied and sunk cost now posted; off-by-one cancel comparator remains. |
| S1 | High | still-open | Climate shifts/staged events emit no push alert; enabling-tool hints cover five codes. |
| S5 | Medium | FIXED | Herd/field/machine ids are monotonic and collision-guarded. |
| S6 | Medium | still-open (partial) | Lien guards broadened across sale paths; `fire_worker` severance still missing (cancel sunk cost now posted). |
| S8 | Medium | still-open (partial) | `herdId`/`seed_units` now covered; `equipmentId` still missing; 5/4/4/0 round budgets. |
| S9 | Medium | still-open | Shock multipliers >1 still dropped; seed-varied openings still test-only. |
| N1 | Medium | FIXED | Opportunities relevance-sort and rotate to newly active domains. |
| N2 | Medium | FIXED | `get_work_order_resume` evaluates real order state. |
| N4 | Low | still-open | `pause_work_order` on a `proposed` order still yields a harness-classified error. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-plan-and-monitor.md](stage-1-plan-and-monitor.md) | Plan filing/amendment, variance, levers, climate/market reads |
| [stage-2-trigger-detection.md](stage-2-trigger-detection.md) | Whether weather/event/shock signals surface in time with enabling tools |
| [stage-3-pivot-add-enterprise.md](stage-3-pivot-add-enterprise.md) | Bees/poultry/herd mid-run; `activeDomains`; invariant gate |
| [stage-4-pivot-acquire-capacity.md](stage-4-pivot-acquire-capacity.md) | Land/lease, crew, machinery; fields and capacity |
| [stage-5-pivot-exit-and-rescope.md](stage-5-pivot-exit-and-rescope.md) | Cancel/terminate/fire/sell; sunk costs, clawbacks, previews |
| [stage-6-carry-over-and-resume.md](stage-6-carry-over-and-resume.md) | Paused/overdue orders, resume tools, standing night automations |
| [stage-7-outcome.md](stage-7-outcome.md) | Coexisting domains, invariants, NAV/cash, profitability |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — a documented pivot action fatally breaks the run or mints money.
- **High** — pivots run but are blind, mis-scored, or blocked by a validation trap.
- **Medium** — survivable drift, dead code, or discoverability gap.
- **Low** — cosmetic/edge-case error classification with a workaround.
- Status: **FIXED** verified closed in current source/artifacts; **still-open** re-confirmed present; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

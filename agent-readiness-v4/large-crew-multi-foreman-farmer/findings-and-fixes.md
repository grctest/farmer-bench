# Findings and fixes — large crew / multiple foremen (v4)

Severity-ranked with exact file/symbol fixes. Every v3 finding marked `still-open` or `NEW` was re-opened against current source. No probe was run in v4 — claims are "source-verified, runtime not re-probed". v3 IDs retained; **status is v4 status**.

Severity: **Critical** core action unusable/crash (none); **High** load-bearing mechanic missing/unread; **Medium** loop degraded/misleading; **Low/Info** robustness/cohesion/evidence caveats. Status: **FIXED**, **PARTIAL** (sub-item fixed, outcome short — seed 1 unprofitable), **still-open**, **NEW**, **REGRESSED** (none NEW/REGRESSED here).

---

## NEW-V3-2 — Info — still-open — Reflection reads consume the 3-round budget

**Evidence.** `src/farmbench/runner/dispatcher.ts:482-497` admits `get_*`/`readOnly` tools in reflection, but successful calls still call `chargeSessionRound`; rejected reads are exempt at `:640-641`. `MAX_REFLECTION_ROUNDS = 3` (`src/farmbench/engine/clock.ts:52`). Source-verified, runtime not re-probed.
**Impact.** Inspecting `get_org_chart`, `get_task_queue` and `get_delegation_status` to clear a review backlog can auto-close reflection in ~3 reads.
**Exact fix.** Exempt successful `get_*` reads from `chargeSessionRound`, matching the rejection path; add a regression that three informational reads do not close reflection.

## CF-5 — Medium — FIXED — Night quit roll now uses reported resignation risk

**Evidence.** `src/farmbench/engine/labor-system.ts:727-748`: `quitProbability = Math.max(QUIT_PROBABILITY, resignationRisk(updated.fatigue, (state.labour?.payrollOverdueDays ?? 0) > 0))`, with `resignationRisk` imported from `src/farmbench/engine/crew-morale.ts:12` at `labor-system.ts:6`. Onboarding derivation remains in `src/farmbench/engine/task-assignments.ts`. Source-verified.
**Fix:** none; keep a late-pay vs current-pay quit regression.

## CF-11 — Info — PARTIAL — Benchmark profitability flags verified; seed 1 unprofitable

**Evidence.** `docs/reference/scripted-year-baseline.json` seed 1/2/3 profits −478,835 / +945,707 / +1,469,650 cents (2/3 profitable, seed 1 `profitable: false`). `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 now only defines the published-flag threshold; `:40-55` fails closed when a published flag disagrees with recomputed profit in either direction, not because a seed is unprofitable. `lat.md/validity-evidence.md` and `README.md:3` record seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. No crew-specific reference or band exists — the reason for PARTIAL.

## NEW-V3-1 — Low — FIXED — Capacity base.crew discrepancy resolved

**Evidence.** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:80` now documents `base` as "a fallback for callers with no state, never a phantom-slot floor" and computes `crew: 1 + employed`; machines/trucks still honour positive bases (`:88-96`). The old comment/behavior mismatch is closed at source. **Fix:** none.

## Fixed paths preserved

CF-1 capacity drives session/scheduler/status/work-order tools; CF-2 `promote_worker` + foreman descriptions; CF-3 `taskReviewScore`/`reviewThreshold` Night fail-closed; CF-4 `get_hire_market` + skill binding; CF-6 `planChore(managerId)` / `assign_task` foreman resolution; CF-7 reflection reads (`dispatcher.ts:482-497`); CF-8 `get_delegation_status` single registration (`registry/delegation.ts`, `registry.ts` filter); CF-9 constant 0.6 review credit (`worker-performance.ts:51-64`); CF-10 payroll clearing (`labor-payroll.ts:104-129`) + undefined-arg rejection (`dispatcher.ts:985-999`); v2 NEW-1 coaching → chore quality (`task-assignments.ts`); v2 NEW-2/3 allowlist/hire-first notes in tool descriptions.

## v3 findings now closed or downgraded by applied fixes

- **CF-5** — `resignationRisk` wired into the Night quit lottery (`labor-system.ts:6,727-748`).
- **CF-11 (publication half only)** — bidirectional flag checks and corrected `lat.md/validity-evidence.md`/`README.md:3`; the finding stays **PARTIAL** because seed 1 remains unprofitable and no crew-specific band exists.
- **NEW-V3-1** — capacity base.crew semantics documented as fallback.
- No other v3 still-open crew finding was closed.

## Recommended fix order

1. NEW-V3-2 (reflection read budget) — small ergonomic fix.
2. Preserve all FIXED paths with regressions; do not reintroduce fixed-probability quits, duplicate status tools, or review-quality leakage.
3. Optional: publish a crew-specific 365-day reference band once economics are further calibrated.

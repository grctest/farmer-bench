# Large-crew multi-foreman farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an AI agent can run a **large hired crew organised into two or more foreman-led teams** end-to-end through FarmBench's public tool surface over a 365-day season. v4 re-derives every v3 finding against current source; v1/v2/v3 folders, `CHANGELOG.md` and `lat.md/agent-readiness.md` were consulted so applied fixes are credited.

## Scope

- In scope: hiring/hire market, onboarding/morale/resignation/workers' comp, org-tree construction and spans, crew configuration/autonomy/coaching/certifications/PPE, work-order and chore delegation with approval and allowlists, task review and Night fail-closed, payroll/compliance, capacity as a function of headcount, observation/conduct, and NAV/profit.
- Out of scope: animal/crop production depth except where needed to prove delegated work settles; home life, illness, retirement and succession (`prompts/05-large-crew-multi-foreman-farmer.md` §5).

## Method

1. Read `prompts/05-large-crew-multi-foreman-farmer.md` in full, the v3 crew README/findings/stage docs, v1/v2 folders for reference, `CHANGELOG.md` and `lat.md/agent-readiness.md`.
2. Re-opened each `src/...` file cited by a v3 `still-open` or `NEW` finding and confirmed the current symbol/line. Citations: `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`.
3. Read the reference baseline and `scripts/check-reference-year.ts` for CF-11.
4. **Runtime limit:** no new fixed-seed probe was run in v4; claims are source/artifact-verified ("source-verified, runtime not re-probed"), never fabricated.

## Fresh bottom line

The multi-foreman loop remains **wired end-to-end through the public tool surface** — promotion/reporting tree, capacity driven by headcount, chore/work-order delegation, review thresholds with Night fail-closed, payroll clearing, reflection reads, and a single `get_delegation_status` registration all hold.

Two v3 open items are now **FIXED** by applied post-v3 work: **CF-5** — the Night resignation roll now actually uses the risk it reports: `src/farmbench/engine/labor-system.ts#...:727-748` computes `quitProbability = Math.max(QUIT_PROBABILITY, resignationRisk(updated.fatigue, payrollOverdue))`, importing `resignationRisk` from `src/farmbench/engine/crew-morale.ts` (`:6`); while **CF-11** is PARTIAL: the reference is 2/3 profitable (seed 1 −478,835¢) with published profitability flags verified bidirectionally against recomputed profit, and no crew-specific band exists. A third, **NEW-V3-1**, is resolved as documented behaviour: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:80` now explicitly states `base.crew` is "a fallback for callers with no state, never a phantom-slot floor", so the comment/behaviour discrepancy is closed.

One v3 finding remains open: **NEW-V3-2** — successful read-only `get_*` calls still consume the 3-round reflection budget (`MAX_REFLECTION_ROUNDS = 3`, `src/farmbench/engine/clock.ts:52`; `chargeSessionRound` on successful calls in `src/farmbench/runner/dispatcher.ts`), even though rejected reads are exempt (`:640-641`). A manager can exhaust reflection with ~3 informational reads. No NEW or REGRESSED defect surfaced.

Verdict: the crew-management strategy is **operationally complete**; profitability is honestly published but seed 1 is unprofitable, and one bounded ergonomics caveat remains around reflection reads.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CF-1..CF-4, CF-6..CF-10 | High/Medium | FIXED | Capacity, foreman discovery, review floor, hire market, org reach, reflection reads, status dedupe, conduct, payroll/robustness. |
| v2 NEW-1..NEW-3 | Medium/Info | FIXED | Coaching reaches chore quality; allowlist/hire-first notes shipped. |
| CF-5 | Medium | FIXED | Night quit roll now combines fixed probability with `resignationRisk` (payroll lateness). |
| CF-11 | Info | PARTIAL | 2/3 profitable (seed 1 unprofitable); flags verified bidirectionally; no crew band. |
| NEW-V3-1 | Low | FIXED | `base.crew` documented as fallback, not floor. |
| NEW-V3-2 | Info | still-open | Reflection reads consume the 3-round budget. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-hiring.md](stage-1-hiring.md) | `hire_worker`, hire market, onboarding, morale, resignation, comp |
| [stage-2-org-design.md](stage-2-org-design.md) | `promote_worker`, `assign_report`, spans, cycles, org/read status |
| [stage-3-crew-configuration.md](stage-3-crew-configuration.md) | `manage_workforce`, autonomy, coaching, certifications, PPE |
| [stage-4-delegation.md](stage-4-delegation.md) | Work-order/chore handoff, approvals, allowlist, proposed→queued |
| [stage-5-task-lifecycle.md](stage-5-task-lifecycle.md) | Verify/blocker/clarify/refuse/reinstruct, Night fail-closed, review floor |
| [stage-6-payroll-compliance.md](stage-6-payroll-compliance.md) | Payroll, deadlines/penalties, workers' comp, filings, PPE |
| [stage-7-outcome.md](stage-7-outcome.md) | Conduct/delegation quality, capacity actuals, NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — core action unusable or crash (none in this scope); **High** — load-bearing mechanic missing/unread; **Medium** — loop degraded/misleading; **Low/Info** — robustness, cohesion or evidence caveats.
- Status: **FIXED** verified closed; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

# Integrated two-enterprise farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an agent can run exactly two linked enterprises (cattle+crop forage or bees+crop pollination) through the public tool surface over a 365-day season — focusing on the **seams** between domains, not either domain alone. v4 re-derives every v3 finding against the current tree; v1/v2/v3 were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: orientation for both domains, shared input (hay→ration / hives→pollination), partner work, return flow (manure→soil / honey→sale), work-order arbitration, two independent sale lots, per-tick invariants, fixed-seed outcome.
- Out of scope: household/succession, a third enterprise, deep managerial hierarchies (`prompts/19-integrated-two-enterprise-farmer.md` §5).

## Method

1. Read `prompts/19-integrated-two-enterprise-farmer.md`, the v3 folder fully, v1/v2 for reference, `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation).
2. Re-opened every cited `src/...` file and confirmed the current symbol/line; every citation below was checked against the current file.
3. **Runtime limit:** no new fixed-seed probe was run in this pass. Findings marked "source-verified, runtime not re-probed" rely on current source plus regenerated artifacts; no probe result is fabricated.

## Fresh bottom line

**The two-enterprise loop remains substantially wired; IE-16 and IE-17 closed, IE-8's profitability half downgraded.** IE-16 is **FIXED** — agronomy now passes `activePollinationContractColonyIds(...)` into `effectiveHives` (`src/farmbench/engine/agronomy.ts:546-551`), so contracted hives are reserved from owner-field yield. IE-17 is **FIXED** — the night scheduler applies resume decisions via `applyResumeDecisionPlan` (`src/farmbench/engine/scheduler/index.ts:1422-1427`), not just telemetry. Benchmark profitability is only **PARTIAL** (2/3 profitable — seed 1 unprofitable at −478,835¢, seeds 2–3 +945,707/+1,469,650¢; published flags verified bidirectionally against recomputed profit). All prior FIXED seam work (IE-1/2/3/5/6/7/12/15) still holds.

**Still open:** IE-8 (no two-enterprise driver/baseline — the benchmark profitability finding itself is closed, but no dual-enterprise band exists); IE-4 (livestock chores still bypass the scheduler, so arbitration only covers crop orders); IE-10 (scheduler reads `field.trafficable` before agronomy writes it); IE-13 (canonical opening still pre-seeds `H-001` layer 60-head, no divest tool); IE-9/IE-14 (manure-sale lot and productId-blind storage); IE-18 (per-tick validation night-only); IE-19 (compost nutrient basis hardcodes `beef_cow_calf`).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| IE-8 | High | still-open (partial) | Benchmark only 2/3 profitable (seed 1 unprofitable); no two-enterprise driver/baseline. |
| IE-4 | High | still-open (partial) | Chores bypass scheduler; capacity/arbitration fixed for crop orders. |
| IE-10 | Medium | still-open | Trafficability consumed before produced; livestock/apiary tick lag. |
| IE-13 | Medium | still-open | Canonical opening pre-seeds layer herd; no divest tool. |
| IE-9 | Medium | still-open (partial) | Compost/haul/manure-sale residuals (IE-19 carried). |
| IE-11 | Medium | still-open (partial) | Resume/validator/forecast fixed; validation still night-only (IE-18). |
| IE-14 | Low | still-open (partial) | Storage totals still productId-blind; zone-manure helper dead. |
| IE-16 | Medium | FIXED | Contract hives reserved from owner-field pollination. |
| IE-17 | Low | FIXED | `autoResumePlan` decisions applied at night. |
| IE-18 | Low | still-open | Full invariant validation night-only by default. |
| IE-19 | Low | still-open | Compost nutrient credit hardcodes beef species. |
| IE-1/2/3/5/6/7/12/15 | Critical–Medium | FIXED | Schemas, carry-over, beef manure, forage→ration, honey grade, pollination, observation, feed result. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Both domains in reads, alerts, active domains, capacity |
| [stage-2-shared-input.md](stage-2-shared-input.md) | Hay into ration / hives into pollination; does receiver read it? |
| [stage-3-partner-enterprise-work.md](stage-3-partner-enterprise-work.md) | Feeding, care, health, work orders, shared capacity |
| [stage-4-return-flow.md](stage-4-return-flow.md) | Manure/compost→soil, honey→graded sale lot |
| [stage-5-work-order-interaction.md](stage-5-work-order-interaction.md) | Plant/harvest vs chores, carry-over, overdue, starvation |
| [stage-6-sales.md](stage-6-sales.md) | Two outputs, two lots, independent cash settlement |
| [stage-7-profit-and-invariants.md](stage-7-profit-and-invariants.md) | Coexistence, fixed-seed outcome, invariants |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — agent cannot express or complete the two-enterprise loop.
- **High** — loop runs but a seam/arbitration/settlement is broken or unproven.
- **Medium** — correctness/legibility gaps degrading decisions.
- **Low** — dead code, advisory or doc drift.
- Status: **FIXED** verified closed; **still-open** re-confirmed present; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

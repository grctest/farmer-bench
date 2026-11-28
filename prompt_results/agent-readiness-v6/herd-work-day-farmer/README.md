# Herd-work-day farmer — agentic readiness audit (v6, re-run against current source)

## Overall verdict

**Partially functional.** Weigh, hoof-trim, drench and fridge-warming mechanics are live with owner-only Night callers and species-specific weight baselines. Booking still creates only a muster record (no scheduler work order), caller skill is echoed only on rejection, and drench withdrawal ticks remain a hard-coded constant.

- **Technical support:** Partial.
- **Economic viability:** Not demonstrated. Reported separately; no fixed-seed season was executed.

## Scope and evidence frame

Prompt `prompts/scenario-prompts/54-herd-work-day-farmer.md` section 3, stages 1–7. Seed: `--seed 1 (proposed, not executed)`; ruleset: `standard`; opening scenario: standard opening with a detailed livestock herd, herd-work/livestock/labor domains active; horizon: 365 days / four phases; herd-work Night pass runs owner-only.

## Method and evidence labels

Source-first reading of every prompt section 4 symbol, then focused lat.md/README/CHANGELOG cross-check. Prior folder text used only as a lead. No bun test, check chain, dispatcher probe or live model (no operator authorization); runtime not re-probed.

Labels used: **source-verified** (current code read this session), **committed-artifact** (dated committed evidence such as CHANGELOG/lat.md state), **historical** (prior report, status not inherited), **runtime-probed** (none in this audit). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Severity counts (open findings)

| Critical | High | Medium | Low |
| --- | --- | --- | --- |
| 0 | 0 | 2 | 1 |

## Stage documents

| Stage | Verdict | Document |
| --- | --- | --- |
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Booking | Partially functional | [stage-2-booking.md](stage-2-booking.md) |
| 3 Weigh sessions | Partially functional | [stage-3-weigh-sessions.md](stage-3-weigh-sessions.md) |
| 4 Drench decisions | Partially functional | [stage-4-drench-decisions.md](stage-4-drench-decisions.md) |
| 5 Cold chain | Partially functional | [stage-5-cold-chain.md](stage-5-cold-chain.md) |
| 6 Condition follow-through | Partially functional | [stage-6-condition-follow-through.md](stage-6-condition-follow-through.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. HW-01 — [Medium] Booking creates a muster record, not a scheduler work order
2. HW-02 — [Medium] Operator qualification echoes caller skill only on rejection
3. HW-03 — [Low] Drench withdrawal ticks are a hard-coded constant

## Now-fixed since the prior v6 audit (source-verified)

- HW-04 (feed-hazard wired)
- HW-05 (weight/fridge/efficacy wiring)

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

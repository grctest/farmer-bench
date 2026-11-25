# Herd-work-day farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** Session scheduling, weighed readings, FEC-directed drench with resistance, one-time completion, cold-chain efficacy and condition follow-through are live through current source; the v4 timing/capacity/BCS/fridge gaps are closed here. Booking creates a priced muster record but no scheduler work order, an unknown drench product is accepted for any species, and no muster-specific profitability band is published. No runtime success is claimed; this is a source-only snapshot.

- **Technical support:** Partial. `manage_herd_work` schedule/weigh/drench/trim/status and the Night fridge pass have live handlers and callers, but completion is a direct call rather than an activated scheduler order.
- **Economic viability:** Not demonstrated. The committed reference leaves seed 1 unprofitable and no muster band exists.

## Scope

`prompts/54-herd-work-day-farmer.md` §3 stages 1–7: orientation, booking, weigh sessions, drench decisions, cold chain, condition follow-through, profit. Fixed seed (`--seed 1`), `standard` ruleset, opening herd/power state, 365-day horizon.

## Method and evidence labels

- Read the prompt in full, all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`, then current `src/`. Prior `agent-readiness-v3/v4` folders were consulted only after current-source analysis and as leads.
- Evidence labels: **source-verified**, **committed-artifact**, **historical**. Nothing is labelled runtime-probed.
- No `bun test`, check chain, CLI command, script, runtime probe or live provider was run. No source, test, catalog, config or `lat.md/` file was modified.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 0 | 1 | 1 | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Booking | Partially functional | [stage-2-booking.md](stage-2-booking.md) |
| 3 Weigh sessions | Fully functional | [stage-3-weigh-sessions.md](stage-3-weigh-sessions.md) |
| 4 Drench decisions | Partially functional | [stage-4-drench-decisions.md](stage-4-drench-decisions.md) |
| 5 Cold chain | Fully functional | [stage-5-cold-chain.md](stage-5-cold-chain.md) |
| 6 Condition follow-through | Partially functional | [stage-6-condition-follow-through.md](stage-6-condition-follow-through.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. HW-01 — booking creates a priced muster record but no scheduler work order or auto-activation.
2. HW-02 — unknown drench product strings are accepted for any species.
3. HW-03 — `feedHazardTrigger` has no production caller.
4. HW-04 — no muster profitability band; seed 1 unprofitable.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

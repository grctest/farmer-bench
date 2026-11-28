# Seedbed and plant-population farmer — agentic readiness audit (v6, re-run against current source)

## Overall verdict

**Partially functional.** Population, seedbed/downforce, trafficability-bound planting, work-order queueing and stand valuation are live; target population remains advisory and not observable as an achieved value, plate/meter/cleanout mismatches are warnings only, and zone-fanout effect parity has no explicit invariant.

- **Technical support:** Partial.
- **Economic viability:** Not demonstrated. Reported separately; no fixed-seed season was executed.

## Scope and evidence frame

Prompt `prompts/scenario-prompts/57-seedbed-plant-population-farmer.md` section 3, stages 1–7. Seed: `--seed 1 (proposed, not executed)`; ruleset: `standard`; opening scenario: standard opening fields, planting/scheduler/observability/w3-read domains active; horizon: 365 days / four phases; work orders can queue across ticks within the season.

## Method and evidence labels

Source-first over every prompt section 4 symbol, then focused lat.md/README/CHANGELOG. Prior folder text used only as a lead. No bun test, check chain, dispatcher probe or live model (no operator authorization); runtime not re-probed.

Labels used: **source-verified** (current code read this session), **committed-artifact** (dated committed evidence such as CHANGELOG/lat.md state), **historical** (prior report, status not inherited), **runtime-probed** (none in this audit). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Severity counts (open findings)

| Critical | High | Medium | Low |
| --- | --- | --- | --- |
| 0 | 0 | 2 | 1 |

## Stage documents

| Stage | Verdict | Document |
| --- | --- | --- |
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Populations | Partially functional | [stage-2-populations.md](stage-2-populations.md) |
| 3 Seedbed and downforce | Partially functional | [stage-3-seedbed-and-downforce.md](stage-3-seedbed-and-downforce.md) |
| 4 Planting settlement | Partially functional | [stage-4-planting-settlement.md](stage-4-planting-settlement.md) |
| 5 Early threats | Partially functional | [stage-5-early-threats.md](stage-5-early-threats.md) |
| 6 Stand value | Partially functional | [stage-6-stand-value.md](stage-6-stand-value.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. SP-01 — [Medium] Target population is advisory and not observable as an achieved value
2. SP-02 — [Medium] Plate/meter mismatch and cleanout claims are warnings, not enforced gates
3. SP-04 — [Low] No invariant asserts plant-effect parity across zone fanout

## Now-fixed since the prior v6 audit (source-verified)

- SP-03 (legacy wrapper documented)

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

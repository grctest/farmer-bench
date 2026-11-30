# Seedbed and plant-population farmer — agentic readiness audit (v6, re-run against current source)

## Overall verdict

**Partially functional.** Population, seedbed/downforce, trafficability-bound planting, work-order queueing and stand valuation are live. Target population remains advisory and not persisted as an achieved value; plate/meter/cleanout mismatches are warnings only; zone-fanout parity has no explicit invariant.

- **Technical support:** Partial.
- **Economic viability:** Not demonstrated; no fixed-seed season executed.

## Scope and evidence frame

Prompt `prompts/scenario-prompts/57-seedbed-plant-population-farmer.md` section 3, stages 1–7. Seed: `--seed 1 (proposed, not executed)`; ruleset: `standard`; opening scenario/state: standard opening fields, planting/scheduler/observability/w3-read domains active; horizon: 365 days / four phases. work orders queue and resume across ticks; trafficability gates planting and scheduler paths.

## Method and evidence labels

Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Severity counts (open findings)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 2 | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Populations | Partially functional | [stage-2-populations.md](stage-2-populations.md) |
| 3 Seedbed and downforce | Partially functional | [stage-3-seedbed-and-downforce.md](stage-3-seedbed-and-downforce.md) |
| 4 Planting settlement | Partially functional | [stage-4-planting-settlement.md](stage-4-planting-settlement.md) |
| 5 Early threats | Fully functional | [stage-5-early-threats.md](stage-5-early-threats.md) |
| 6 Stand value | Not verifiable | [stage-6-stand-value.md](stage-6-stand-value.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. SP-01 — [Medium] Target population is advisory and not observable as an achieved value
2. SP-02 — [Medium] Plate/meter mismatch and cleanout claims are warnings, not enforced gates
3. SP-04 — [Low] No invariant asserts plant-effect parity across zone fanout

## Now-fixed since the prior v6 audit (source-verified)

- SP-03 (Low) — legacy loam crusting wrapper marked deprecated

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Medium 2, Low 1 open finding(s). Resolved: SP-03 — crustingStandFactor texture. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.

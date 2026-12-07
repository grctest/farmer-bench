# Mineral-and-copper-safety farmer audit

Persona: a trace-mineral balancer whose edge is precision dosing - correcting deficiencies while respecting copper-toxicity limits and withdrawal days over a 365-day season.

## Overall verdict

**Partially functional.**

- **Technical result:** mineral status, supplementation, copper assessment, poisoning consequences and withdrawal sale gates are wired in source. Caller-forged deficiency flags are refuted (the handler derives flags from state and echoes caller input as ignored). The confirmed gap is a detail-tier divergence in copper-attribution outcomes (MN-01); the `attributionCapped` sale-gate field now exists.
- **Economic result:** **not established.** Fixed setup seed 42, `realism_v1`, "standard diversified farm", 365 days - **not re-probed**.

## Evidence setup

| Field | Value |
|---|---|
| Seed | 42 (fixed; not re-probed) |
| Ruleset | `realism_v1` |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Detail | `individual` (single mode) |
| Runtime | **not re-probed** |

## Stage index

| Stage | Document | Result |
|---|---|---|
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source) |
| 2 | [stage-2-balancing.md](stage-2-balancing.md) | Functional (source) |
| 3 | [stage-3-deficiency-evidence.md](stage-3-deficiency-evidence.md) | Functional (source) |
| 4 | [stage-4-copper-consequence.md](stage-4-copper-consequence.md) | Partial - MN-01 |
| 5 | [stage-5-withdrawal-sale-gates.md](stage-5-withdrawal-sale-gates.md) | Functional (source) |
| 6 | [stage-6-hazard-condition.md](stage-6-hazard-condition.md) | Functional (source) |
| 7 | [stage-7-cost-profit-repeatability.md](stage-7-cost-profit-repeatability.md) | Not established |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0 / High 0 / Medium 1 / Low 2.

## Scope

Agentic farming operations only. Energy rations, breeding, health programmes and marketing are out of scope except where a mineral decision changes them.

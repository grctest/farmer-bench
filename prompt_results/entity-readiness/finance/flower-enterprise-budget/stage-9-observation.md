# Stage 9 - Observation and auditability of the margin

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## What the agent can see

- `get_flower_enterprise_budget`: per-crop or aggregate revenue with posting ids, labour /
  cooler / packing / cull-loss lines with `FlowerCostProvenance`, total cost, margin, cut
  count, bunches on hand, cull bunches and share, demand cap, settled bunches and headroom.
- `buildObservation`: `flowerEnterprise` is included when a flower crop has activity
  (`observe-views.ts` 4682/5154/3659), with the same by-crop budgets and enabling tools
  (`manage_storage action=hold_flowers`, `sell_direct`).
- Night notices: `FLOWER_EXPIRY_DEADLINE` / `FLOWER_EXPIRED` per lot, `FLOWER_SETTLEMENT`
  per settlement key, both with enabling tools and crop-year deadlines
  (`advanceFlowerEnterpriseNight`).
- Capacity and cooler alerts through `flowerCoolerCapacityGate` in `observe-alerts.ts`.

## Assessment

Per-cut revenue? Aggregated, not per cut - the budget is per crop. Cumulative costs, cull
share, demand headroom and net margin are all reported. A margin that exists only in a
scoring file would be a finding; here the margin is in the tool and the observation, so
FBE-03 is resolved.

Weakness: the budget discloses the four cost lines it computes, but seed/fertility/hire
costs are absent from the readout entirely (FBE-07), so the agent sees an incomplete margin
without any "missing cost" flag.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Budget readout exposes lines and provenance | `registry/diversification.ts#get_flower_enterprise_budget` | source-verified |
| Observation carries it | `observe-views.ts` flower view | source-verified |
| Deadline/notice delivery | `advanceFlowerEnterpriseNight` | source-verified |

## Verdict

Fully functional for observability of computed state; the incompleteness is in the cost stack, not the readout.

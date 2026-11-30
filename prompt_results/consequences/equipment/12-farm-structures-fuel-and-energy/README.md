# Consequence audit — farm structures, fuel and energy (SOURCE-ONLY)

Scope: scenario `STRUCTURES` assets (barn, machine_shed, grain_bin_hopper, fuel_tank,
water_system, perimeter_fence), linked infrastructure assets (grain_bin, silo),
protected cultivation (greenhouse, high_tunnel, nursery, cold_frame), fuel reserve and
delivery, incident spill/fire response, greenhouse climate, and power/energy settlement.

## Overall verdict: Partially functional

Technical result: **Partially functional** — storm, flood, spoilage, shelter-loss,
outage and repair seams are live end-to-end, but fuel leak, contaminated-fuel and
machine-fire seams are absent.
Economic result: **Partially functional** — structure, grain-lot and energy outlets
consume the same persisted condition/spoilage truth, but the diesel lot carries no
quality stamp, so unsafe fuel cannot be refused or discounted at sale.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`,
perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days
(730 days for year-boundary claims). No runtime probe was performed: no tests, lint,
typecheck, `lat check`, full checks, live providers, or dispatcher calls were run.
All claims below are source-derived only.

## Evidence classes

- **source-verified**: symbol located in source with at least one live caller traced.
- **committed-artifact**: file, catalog entry, playbook label or doc constant present in
  the repo without a fully traced live caller chain.
- **historical**: prior `prompt_results/` text (not used as proof here).

## Gate verdicts

| Gate | Verdict | File |
|---|---|---|
| 1. Triggerable and reachable | Partially functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2. Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3. Progressive and bounded | Partially functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4. Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 5. Persistent | Partially functional | [gate-05](gate-05-persistent.md) |
| 6. Observable and actionable | Partially functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7. Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8. Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9. Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10. Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

Further detail: [causal-chain-matrix](causal-chain-matrix.md),
[findings-and-fixes](findings-and-fixes.md), [verification](verification.md).

## Caveats

- `STRUCTURES` in `src/farmbench/engine/scenario.ts` is module-private; opening values
  below are read from that table, not from a public export.
- `MAX_STORM_STRUCTURE_DAMAGE_PCT` and `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` are
  module-private clamps in `src/farmbench/engine/infrastructure-assets.ts`.
- `scheduleFuelDelivery` is a module-private helper with live tool callers.
- No fuel-grade, fuel-contamination, tank-leak, or machine-fire symbols were located;
  those rows are recorded as `MISSING` gaps, not as runtime findings.

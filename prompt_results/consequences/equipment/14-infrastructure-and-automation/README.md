# Consequence audit — infrastructure and automation (SOURCE-ONLY)

Scope: infrastructure kinds (`ditch`, `culvert`, `lane`, `field_entrance`, `fence`,
`gate`, `barn`, `silo`, `grain_bin`, `well`, `pump`, `generator`, `flower_cooler`),
automation controls, sensors, and energy sites (`solar`, `wind`, digester) — from
deferred maintenance through blockage, escape, trafficability loss, cascade, drift,
shortfall, compliance, refusal, valuation and year persistence.

## Overall verdict: Partially functional

Technical result: **Partially functional** — inspection/repair, drainage, field-gating,
predation, power/generator, automation lifecycle, sensing and energy settlement are
live, but runoff-contamination, sensor-recalibration, energy-shortfall load-shedding
and generator-specific spill/fire seams are absent.
Economic result: **Partially functional** — asset resale, maintenance debt, energy
revenue and decommission liability settle from persisted state, but flood-damaged
output has no traced same-gate refusal at every outlet.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`,
perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 days
for year-boundary claims; `realism_v1` where zone/grid sensing matters). No runtime
probe was performed: no tests, lint, typecheck, `lat check`, full checks, live
providers, or dispatcher calls were run.

## Evidence classes

- **source-verified**: symbol located with at least one live caller traced.
- **committed-artifact**: catalog JSON, playbook labels, or design-doc claims without
  a fully traced live caller chain.
- **historical**: prior `prompt_results/` text (not used as proof here).

## Gate verdicts

| Gate | Verdict | File |
|---|---|---|
| 1. Triggerable and reachable | Partially functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2. Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3. Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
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

- Infrastructure asset ids are caller/persisted ids, not catalog machine ids; the
  `barn`/`silo`/`grain_bin` kinds are distinct from scenario `STRUCTURES` entries.
- Automation assets, sensors and energy sites are separate state models with their own
  lifecycles; they are not conflated here.
- Runoff-contamination, sensor-recalibration, load-shedding-order and
  generator-specific spill/fire symbols were not located; those rows are `MISSING`
  gaps, not runtime findings.

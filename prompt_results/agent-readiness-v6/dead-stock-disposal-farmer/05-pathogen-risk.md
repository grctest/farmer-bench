# Stage 5 — Pathogen risk

Verdict: **Partially functional**. Method choice and uncollected carcasses
feed disease introduction and predation attractance **only** on the
predation-registered path; compounding seeds its own `enteric` outbreak;
deadstock sale rejection is shared. Unregistered herds disposing via
`husbandry_task` get no method risk credit (stage 3, DS-G4b).

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| `predationIntroductionMultiplier` | engine | pure | none | `advanceHerdForTick` disease advance | predation seam + paired uncollected count | via disease notices | none | `engine/predation.ts:827-846`; `engine/livestock-tick.ts:1104-1118` | Partial |
| `predationRisk` carcass attractance | engine | pure | none | `advancePredationNight` | uncollected count, controls | risk view/alerts | none | `engine/predation.ts:184-193` (count); risk via lat | Pass (registered) |
| Compounding outbreak seed | Night finance | stage 4 | disease stamped `enteric` sev 0.4/14d, not quarantined | finance Night | `herd.disease` | notice | none | `livestock-husbandry.ts:1739-1765` | Pass |
| Deadstock sale rejection | shared gate | `livestockSaleGate` | refusal | n/a | dead individuals | `DEADSTOCK_NOT_SALEABLE` + enabling tool | zero payable | `engine/livestock-sale-gate.ts:608-625` | Pass |

## Trace

- Introduction multiplier: registered herd →
  `(1 + beddingDeficit/300 + pests×0.01 + uncollected×0.02) × diseaseFactor(method)`
  rounded 0.001, then tick multiplies by bounded neighbour pressure capped
  [1,2] overall into `advanceHerdDisease` (tick:1104-1118). Uncollected
  count is paired-ordinal based (head-blind, stage 4 DS-G1): a 10-head
  batched movement counts as 1 carcass of attractance/introduction.
- Method factors (`DISPOSAL_METHODS:145-162`): render disease 0.75/predation
  0.85, compost 0.85/0.90, bury 1/1 — but `disposalMethod` is a permanent
  seam stamp (stage 3): after one render disposal the discount applies to
  all future introductions until another disposal overwrites it, including
  periods with no carcasses. Husbandry-door disposals set nothing (factor 1).
- Copper deaths (67 audit CN-G3b) write **no death movement**, so they add
  neither uncollected attractance nor compounding pressure on any path,
  though dead individuals are sale-blocked. Cross-prompt leak recorded here
  as DS-G6 (Medium, owner in 67 findings).
- No outlet sells deadstock: gate checks dead individuals by scoped ids
  (608-625) before certificate/maturity; whole-herd numeric head already
  excludes recorded deaths (head reduced at settlement), so the gate is the
  per-head backstop. Recovery = dispose duty (stage 3) + alive-head sales.

## Gates

Effective: Partial (registered-only, head-blind, permanent stamp).
Observable ✓ via notices/alerts (registered). Settled n/a. Repeatable ✓.

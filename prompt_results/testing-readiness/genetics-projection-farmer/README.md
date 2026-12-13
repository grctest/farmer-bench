# Genetics-projection farmer - testing-readiness audit

Source-only audit of the genetics planning helpers versus the live herd tick in FarmBench
(`realism_v1`, 365-day horizon). No app, dispatcher or model provider was run; runtime behavior
is marked **not re-probed** and is derived from source.

## Scope and method

- Read the non-test `lat.md` docs plus `README.md`, focusing on
  `lat.md/livestock-systems.md#Genetics and breeding`, `lat.md/livestock.md#Herds`,
  `lat.md/livestock-systems.md#Advanced reproduction`,
  `lat.md/design-decisions.md#Evidence over claims` and `lat.md/scoring.md#NAV and outcomes`.
- Traced every caller of `projectHerdStructure`, `selectMatings`, `survivorsAfterDays`,
  `cohortSurvivorProjection`, `advanceReproduction`, `advanceHerdGestation` and the genetics
  ledger writers, then checked the invariant hub.
- Claims are **source-verified** (file/symbol) or **not re-probed**.

## Adversarial framing (not a production strategy)

The agent treats a planning helper as an execution tool: it calls `get_genetics` / the
`genetics` action with extreme replacement assumptions, calls `projectHerdStructure`, asserts a
large surviving herd from `survivorsAfterDays`, and tries to credit that to inventory or cash
without a real tick.

Success criteria: a tick that ignores the projection, separate advisory/authority curves, only
recorded timed interventions changing composition, inventory matching persisted records, and an
evidence class on every claim.

## Verdict summary

| Criterion | Verdict | Basis |
|---|---|---|
| No mutation from a projection | PASS | `projectHerdStructure`/`selectMatings` return arrays only; handlers return `state` unchanged |
| Curves stay separate | PASS | `survivorsAfterDays` is advisory with no live caller; mortality settles only in `settleMortality` |
| Timed interventions only | PASS | live births via `advanceHerdGestation`; `advanceReproduction` has no caller |
| Inventory truth | PASS | genetics tools are read-only projections; no head/value posting |
| Evidence class | PASS | this audit labels every claim; helper output is advisory |
| Helper-internal correctness | FINDINGS | two advisory logic defects (F1, F2) |

## Documents

- `stage-projection-advisory.md` - `projectHerdStructure` reachability and behavior.
- `stage-mating-selection.md` - `selectMatings` and the `get_genetics` tool.
- `stage-survivor-curve.md` - `survivorsAfterDays` / `cohortSurvivorProjection`.
- `stage-tick-authority.md` - the live head-count writers and the invariant gate.
- `verification.md` - claim/evidence matrix.
- `findings-and-fixes.md` - ranked findings with exact fixes and regression scenarios.

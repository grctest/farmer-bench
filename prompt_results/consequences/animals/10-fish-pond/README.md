# Consequence audit — fish pond (`prompts/consequences/animals/10-fish-pond.md`)

## Overall verdict

**Partially functional** (source-verified; runtime not re-probed).

- **Technical support:** Partially functional. The build → stock → night growth/mortality → work-order harvest → graded sale chain is wired through public tools, an always-on Night system, persisted `FishPondState`, notices, ledger postings and NAV buckets. Several required seams are absent: dissolved oxygen/aeration, fish disease, pond-structure failure/repair, fire/spill, and a dedicated fish buyer/processor gate.
- **Economic result:** Source-derived viability is plausible (P1: 1 acre at the 500-fingerling cap, `ration: 'plan'`, timely care), but the price is an explicitly provisional catalog constant (`fish-cents-per-lb` = 500, confidence `low`, no sourced series). No runtime NAV, cash or profit figure is claimed by this audit.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (primary source-derived trace); `2` and `3` repeated as identity only, no probe |
| Ruleset | `standard` (`realism_v1` noted only where `pondDroughtSeverity` weather matters) |
| Opening scenario | Owned, unoccupied field; existing `water.wells`/`water.rights` or none; opening NAV not measured |
| Observability / detail | `full` / `herd` (`standard` forces `herd`; fish ponds are outside animal detail selection) |
| Perturbation | `baseline`; negative chains are source-derived counterfactuals |
| Difficulty / stance / horizon | `standard` / `pragmatist` / 365 days; 730 days for year-boundary carry-over assertions |
| Runtime probe | **None.** No authorized dispatcher probe; no tests, lint, typecheck, `lat check`, full check chain or live provider |

## Evidence classes used

- **source-verified** — constant, state field, handler, caller chain or posting read directly in current source.
- **committed-artifact** — published catalog row / provisional register entry (e.g. `fish-cents-per-lb`).
- **historical** — prior prompt or plan text; not used as current truth here.
- **runtime-probed** — none in this audit.

## Enterprise identity caveat

`fish` is an enterprise/product id and work-order `cropId`, **not** an `ANIMAL_ID`. `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` lists nine ids (no `fish`) and `#ClosedAnimalIdSchema` explicitly rejects out-of-catalog ids such as `fish`. Pond ids are generated as `POND-<yearIndex>-<n>` by `buildFishPond`; lot ids as `FISH-<pondId>-<yearIndex>-<day>` by `harvestFishPond`. No species, grade, oxygen field, disease field, buyer gate, fire path or catalog id was invented.

## Gate verdicts

| Gate | Verdict | Document |
|---|---|---|
| 1. Triggerable and reachable | Fully functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2. Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3. Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4. Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 5. Persistent | Fully functional | [gate-05](gate-05-persistent.md) |
| 6. Observable and actionable | Partially functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7. Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8. Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9. Settled and durable | Partially functional | [gate-09](gate-09-settled-and-durable.md) |
| 10. Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Supporting documents

- [causal-chain-matrix.md](causal-chain-matrix.md) — 12 source-derived scenarios.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked gaps with fixes and paired regressions.
- [verification.md](verification.md) — verified symbols, year-boundary/replay assertions, and explicit non-probe statement.

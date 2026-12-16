# Fairness knob pinning audit

Lens: every knob that changes what a model observes is pinned by fairness
evidence, and a missing evidence section fails closed.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) |
| 2 Knob inventory | [02-knob-inventory.md](02-knob-inventory.md) |
| 3 Evidence assembly | [03-evidence-assembly.md](03-evidence-assembly.md) |
| 4 Fairness evidence shape | [04-fairness-evidence-shape.md](04-fairness-evidence-shape.md) |
| 5 Coverage check | [05-coverage-check.md](05-coverage-check.md) |
| 6 Missing-section probe | [06-missing-section-probe.md](06-missing-section-probe.md) |
| 7 Publication attempt | [07-publication-attempt.md](07-publication-attempt.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The evidence *shape* pins eleven fields including all five run knobs and rejects
null knobs, and a missing `v1` section fails V1 closed. The *recomputation* is
the weak seam: no production caller supplies attempt manifests, the fairness
recompute only covers inspection probability and stance, and the V1 commitment
has two incompatible schemes (`commitSeasonSeed` vs `commitEffectiveSeedSet`).

## Sources read

`lat.md/design-decisions.md#Evidence over claims`, `lat.md/validity.md`,
`lat.md/validity-evidence.md`, `lat.md/season-workflows.md#Planning`; code:
`src/farmbench/validity/gates.ts`, `disclosure.ts`, `evidence.ts`,
`production-verifiers.ts`, `src/farmbench/engine/season-seed.ts`,
`src/farmbench/season/manager.ts`, `src/farmbench/season/cli.ts`.

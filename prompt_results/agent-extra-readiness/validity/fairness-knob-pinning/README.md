# Audit index — fairness-knob-pinning farmer (validity/02)

**Verdict: PARTIAL.** V1 pins eleven explicit knobs and fails closed when any is null or mismatched, but the evidence is operator-supplied rather than derived from a seed-1 season, there is no automatic coverage check against newly added observing knobs, and `assertFairnessSettings` has no live caller.

**Lens.** Whether fairness evidence pins every knob that changes what a model sees — not general profitability.

**Method.** Non-test `lat.md` docs + `README.md` read first; source chains traced; Node 26 runtime probes (`/tmp/opencode/fb-probe-validity.mjs`). `bun` absent — no seed-1 dispatcher probe claimed.

## Documents

| Stage | File | Outcome |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Pass — rationale says evidence over prose |
| 2. Knob inventory | [02-knob-inventory.md](02-knob-inventory.md) | Partial — 11 pinned knobs, no auto-discovery |
| 3. Evidence assembly | [03-evidence-assembly.md](03-evidence-assembly.md) | Fail — hand-supplied |
| 4. Fairness evidence shape | [04-fairness-evidence-shape.md](04-fairness-evidence-shape.md) | Pass — exact typed record |
| 5. Coverage check | [05-coverage-check.md](05-coverage-check.md) | Fail for new knobs; pass for declared ones |
| 6. Missing-section probe | [06-missing-section-probe.md](06-missing-section-probe.md) | Pass — fails closed |
| 7. Publication attempt | [07-publication-attempt.md](07-publication-attempt.md) | Partial — CLI-only |
| 8. Evidence/settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Partial |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 4 findings |

## Key anchors

`lat.md/design-decisions.md#Evidence over claims`, `lat.md/validity.md#Publication gates` / `#Independent verifiers`; `src/farmbench/validity/gates.ts:44` `FairnessModelEvidence`, `:151` `ValidityEvidence`, `:275` `evaluateFairness`; `src/farmbench/validity/evidence.ts:58` `buildValidityEvidence`; `src/farmbench/validity/disclosure.ts:122` `assertFairnessSettings`.

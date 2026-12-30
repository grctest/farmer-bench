# Determinism and ruleset-equivalence auditor

Audit of `prompts/testing_prompts/12-determinism-and-ruleset-equivalence-auditor.md` against the current tree (HEAD `412ab859d65ce51726a7d079937577f6f7ede4d6`, 2026-12-28). Re-derived from current source and direct runtime probes. Environment: `bun 1.5.0` on Linux x64; no live model provider was invoked.

## Overall verdict

**CONDITIONAL PASS** — every determinism and ruleset-equivalence contract holds under direct runtime probes, but the publication-evidence lane is **blocked by a stale committed golden canary (V4)** and a stale reference baseline, which this audit deliberately did not regenerate.

- Determinism invariants (streams, canonical hashing, call-pattern invariance, ruleset contract, system order, season seeds): **PASS**.
- Publication evidence (golden canary, reference baseline): **FAIL / BLOCKED** — current `catalogHash` is `052868c4…` while `tests/golden/canary-hashes.ts` pins `b4a67a86…`.

## Invariant results

| # | Invariant | Evidence class | Result |
|---|---|---|---|
| 1 | Stream isolation (`rng.ts#RNG_STREAMS`, seed/stream/day/phase/index addressing) | `runtime-probed` + `source-verified` | PASS |
| 2 | Canonical hashing across processes and locales | `runtime-probed` + `source-verified` | PASS |
| 3 | Call-pattern invariance (`callId` and batch grouping) | `runtime-probed` | PASS |
| 4 | Ruleset contract (`realism_v1` sole ruleset, legacy `rulesetId` omission) | `runtime-probed` + `source-verified` | PASS (with caveats) |
| 5 | System order (`CANONICAL_SYSTEM_ORDER`, `runTick` rejects divergence) | `runtime-probed` + `source-verified` | PASS when `expected` supplied |
| 6 | Season seeds (`assertCommonSeasonSeedSet`, deterministic replicates) | `runtime-probed` + `test-verified` | PASS |
| 7 | Metamorphic and nightly evidence / published gates | `runtime-probed` + `test-verified` | PASS for harnesses; FAIL for stale golden canary |

## Evidence classes

- `runtime-probed` — code executed against the current tree with the probe commands listed in [verification.md](verification.md).
- `test-verified` — an existing test or committed golden vector was executed.
- `source-verified` — the cited file/symbol was read in the current tree.
- `not-run` — explicitly not executed (reasons recorded).

## Report contents

- [01-stream-isolation.md](01-stream-isolation.md)
- [02-canonical-hashing.md](02-canonical-hashing.md)
- [03-call-pattern-invariance.md](03-call-pattern-invariance.md)
- [04-ruleset-contract.md](04-ruleset-contract.md)
- [05-system-order.md](05-system-order.md)
- [06-season-seeds.md](06-season-seeds.md)
- [07-evidence-and-gates.md](07-evidence-and-gates.md)
- [streams-and-hashing.md](streams-and-hashing.md) — quick cross-reference for invariants 1–2
- [ruleset-and-season-contract.md](ruleset-and-season-contract.md) — quick cross-reference for invariants 4–6
- [evidence-and-gates.md](evidence-and-gates.md) — quick cross-reference for invariant 7
- [verification.md](verification.md) — probe log, hashes, and symbol anchors
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes

## Design references read

`README.md` plus the non-test `lat.md` set (`simulation`, `architecture`, `state-model`, `provenance-integrity`, `scoring`, `season-workflows`, `validity`, `validity-evidence`, `catalog`, `catalog-domains`, and the supporting non-test docs used for context). No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` documents were read.

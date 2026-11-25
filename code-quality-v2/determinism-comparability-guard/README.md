# Determinism and comparability guard — analysis-only audit

Read-only audit of FarmBench's reproducibility contract. **No repository file was changed.** All proposed fixes are text-only in [findings-and-fixes.md](findings-and-fixes.md).

Goal audited: a fixed seed must recreate identical *dated occurrences* — weather, buyers/bids, events, pests, yields, shocks — and an identical canonical hash on every replay of the 365-day season.

## Deliverables

| Document | Scope |
|---|---|
| [step-1-stream-inventory.md](step-1-stream-inventory.md) | Stream definitions; hunt for randomness bypassing `RNG_STREAMS` |
| [step-2-draw-addressing.md](step-2-draw-addressing.md) | Seed/stream/day/phase/index addressing, framing, distributions, caches |
| [step-3-dated-occurrences.md](step-3-dated-occurrences.md) | Static, source-derived dated-occurrence comparison table (no live runs) |
| [step-4-order-stability.md](step-4-order-stability.md) | `CANONICAL_SYSTEM_ORDER`, set guard, Night finance order, evidence/canonical sorting, parallel parity |
| [step-5-ruleset-isolation.md](step-5-ruleset-isolation.md) | `standard` vs `realism_v1` gating and legacy-identical hashes |
| [step-6-validation.md](step-6-validation.md) | Read-only validation review; **command-based validation intentionally skipped** |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, in-scope vs out-of-scope, exact proposed changes |

## Method and constraints

- Grounded first in the non-test `lat.md/` docs (notably `simulation.md#Determinism`, `design-decisions.md#Determinism first`/`#Comparability contracts`/`#Hash order`/`#Realism behind data presence`, `weather.md`, `events-markets.md`, `marketing-channels.md`, `validity.md`, `testing.md`) and root `README.md`.
- Then verified claims by reading current `src/farmbench/**` source, the determinism/golden tests, and the check scripts. Every finding is backed by `file:line` citations.
- The earlier `code-quality/determinism-comparability-guard/` audit was consulted only as a light cross-check; all conclusions below were re-verified against current code.
- Per operator instruction, **no commands were executed**: no `bun`, no tests, no repeated-seed CLI runs, no benchmarks, no `lat check`. Evidence is static and source-derived. The dated-occurrence table explains which seed-addressed streams drive which days and why two runs of the same seed must match; it does not contain live run diffs.

## Headline result

The core RNG/ordering/canonicalization design is intact and strong (79 typed streams, injective five-coordinate framing, bounded output-neutral caches, fixed system set/order, locale-free canonical hashing, ruleset gating, golden hash pinning). The prior audit's High finding (two "standard" identities) is fixed and guarded. Remaining gaps toward the full guarantee are led by the non-reproducible default CLI seed policy, a default-seed fallback in the work-window tool that can seed day-1 agent-visible flags with a constant seed, and unproven bit-exactness of parallel Night-close parity. See [findings-and-fixes.md](findings-and-fixes.md).

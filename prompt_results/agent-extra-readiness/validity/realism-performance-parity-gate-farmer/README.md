# Realism performance parity gate - audit index

Prompt: `prompts/extra-prompts/validity/17-realism-performance-parity-gate-farmer.md`
Lens: enabling realism must stay inside published performance budgets without changing
`standard` run hashes.
Repo root: `/workspace/farmer-bench`

## How this audit was run

Static audit only. Per the operator brief, no tests, test suites, benchmarks, season
simulations or dispatcher probes were run, and no live model provider was invoked. Every
finding is backed by a file/symbol pair with its live-caller chain, or by a committed artifact
(`realism/bench/bench.json`, `realism/baseline/2026-12-01/baseline.perf.json`).

Reading scope: the root `README.md` and the non-test `lat.md` corpus (no `plans/`, no
`deferred/`, no `lat.md/tests/**`, no `lat.md/.cache/**`), followed by the source, scripts and
committed bench artifacts they point at. The documents and sections cited in each report were
read directly; sections outside this lens were scanned by heading/grep rather than quoted.

## Deliverables

| Document | Stage |
|---|---|
| [01-ruleset-parity.md](01-ruleset-parity.md) | Stage 1 - does enabling zones and grid leave the canonical hash and opening/final NAV unchanged for `standard`? |
| [02-sharded-versus-inline.md](02-sharded-versus-inline.md) | Stage 2 - are the `workers: 0` fallback and the `workers: 1` sorted-merge path bit-identical? |
| [03-budget-coverage.md](03-budget-coverage.md) | Stage 3 - do budgets and p95 baselines cover realism-heavy labelled cases, and are unlabelled cases skipped rather than invented? |
| [04-regression-detection.md](04-regression-detection.md) | Stage 4 - does a budget or profile comparison actually flag a regression when realism domains activate? |
| [05-evidence.md](05-evidence.md) | Stage 5 - platform/CPU metadata, before/after p95 and a hash-parity proof in the profile artifact. |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol-level fixes. |

## Verdict in one paragraph

The plumbing exists and the happy path runs: the profile measures seven required labels,
records platform/CPU/load metadata, checks Night-close shard counts at 1/2/4/8, and the
release `--collect` step folds the profile verdict into `publishable`. The gate does not hold
the contract it advertises. The only full-year realism measurement is gated against a
self-generated x1.25 baseline - its committed tick p95 is 6,265 ms against a published 50 ms
budget - and it never checks the recorded final state hash. Night-close "parity" is a single
synthetic scalar: the live close is sequential and never measured, the live parity notice is
opt-in, mis-shaped and non-gating, and exact bit identity is not guaranteed because shard
partial sums are regrouped (the live tick says so itself). The release comparator trusts
optional self-attested parity records, and ruleset parity is a one-day check in an optional
self-check command with no genuine `standard` control - the engine has only `realism_v1`.

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 6 |
| Medium | 11 |
| Low | 7 |
| Info | 1 |

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked list and fixes.

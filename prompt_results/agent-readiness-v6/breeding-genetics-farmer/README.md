# Breeding and genetics farmer — agent readiness v6

## Overall verdict

**Partially functional.** The herd is buyable and breedable without crashing: mating recommendations, pedigree inbreeding, parent-derived calf EPDs, calving genetics writes, sync/timed-AI/ET, culling gates and genetics-adjusted sale quotes are all live in current source. Residual gaps are that embryo transfer has no donor genotype accounting, caller-supplied candidates can influence recommendations, and genetic gain has no NAV bucket or runtime economic proof.

- Technical support: Partial — breeding mechanics are live; genetic gain is largely bookkeeping.
- Economic result: Not verifiable — no fixed-seed run executed; committed artifacts show seed 1 unprofitable and no genetics band.

## Scope

One narrow strategy: a herd geneticist selecting matings under an inbreeding ceiling, timing breeding, using sync/AI/ET and culling on value over 365 days. Out of scope: ration formulation, grazing, housing, price strategy, home life (prompt section 5).

## Method and evidence

Read the assigned prompt in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source. Traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Prior v4 material used only as leads after current-source analysis. No tests, check chain, CLI commands, scripts, probes or live providers were run.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Mate selection | Partially functional | [stage-2-mate-selection.md](stage-2-mate-selection.md) |
| 3 Breeding windows | Partially functional | [stage-3-breeding-windows.md](stage-3-breeding-windows.md) |
| 4 Assisted reproduction | Partially functional | [stage-4-assisted-reproduction.md](stage-4-assisted-reproduction.md) |
| 5 Culling | Partially functional | [stage-5-culling.md](stage-5-culling.md) |
| 6 Ledger bounds | Partially functional | [stage-6-ledger-bounds.md](stage-6-ledger-bounds.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **BG-14 (High, design):** genetic gain has no scoring/NAV bucket and no runtime proof within 365 days.
- **BG-07 (Medium):** `transferEmbryo` in `src/farmbench/engine/advanced-reproduction.ts:271-324` validates a donor herd but records no donor genotype/genetic link to the recipient pregnancy.
- **BG-15 (Medium):** `ledgerBreedingCandidates` in `src/farmbench/engine/livestock-genetics.ts:453-493` merges caller-supplied sires/dams with self-declared EPDs into `selectMatings` recommendations.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

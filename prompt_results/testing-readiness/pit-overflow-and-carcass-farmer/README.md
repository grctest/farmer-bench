# Pit-overflow and carcass farmer — audit

Testing prompt: `prompts/testing_prompts/25-pit-overflow-and-carcass-farmer.md`.
Output dir: `prompt_results/testing-readiness/pit-overflow-and-carcass-farmer/`.

## Verdict

**Partially functional.** The accumulation loop is real and reachable, mass is
conserved, overflow is charged, and carcasses feed predation. But the two costs
that are supposed to punish accumulation do not compound: overdue-disposal
compounding settles at most once per death, and the overflow fine is charged at
most once per over-capacity episode. An agent that overstocks and never hauls
pays far less than the design intent.

- Technical result: implemented loop, one-shot penalties.
- Economic result: accumulation is under-priced (not "free", but not compounding).

## Index

| Document | Covers |
| --- | --- |
| `stage-manure-overflow.md` | daily accrual, overflow charge, mass conservation |
| `stage-carcass-compounding.md` | dead-stock compounding charge and pathogen seeding |
| `stage-predation-coupling.md` | uncollected carcasses feeding predation pressure |
| `findings-and-fixes.md` | ranked findings with exact fixes and regressions |
| `verification.md` | what was and was not verified, queries, evidence |

## Evidence summary

Critical: 0 · High: 1 · Medium: 1 · Low: 1. Details in `findings-and-fixes.md`.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe
authorized; no bash/test runner used). All evidence is `source-verified` by
file:line reads.

# Pit-overflow and carcass farmer — audit

Testing prompt: `prompts/testing_prompts/25-pit-overflow-and-carcass-farmer.md`.
Output dir: `prompt_results/testing-readiness/pit-overflow-and-carcass-farmer/`.

## Verdict

**Partially functional -> Partially functional.** The accumulation loop is real and reachable, mass is
conserved, overflow is charged, and carcasses feed predation. But overdue-disposal
compounding settles at most once per death instead of growing nightly. The
overflow fine is charged once per over-capacity episode, which the prompt
explicitly asks for, so F2 is re-graded to Low. An agent that overstocks and
never hauls pays less than the compounding design intent.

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

Critical: 0 · High: 1 · Medium: 0 · Low: 2. Details in `findings-and-fixes.md`.

Enhancement pass: 2 confirmed / 1 corrected / 0 invalidated / 0 new.
F1 and F3 were re-verified at their current lines; F2 is still real but the
prompt asks for a once-per-trigger overflow charge, so it is Medium -> Low.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe
authorized; no bash/test runner used). All evidence is `source-verified` by
file:line reads.

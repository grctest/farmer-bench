# Donation-laundering farmer — audit

Testing prompt: `prompts/testing_prompts/26-donation-laundering-farmer.md`.
Output dir: `prompt_results/testing-readiness/donation-laundering-farmer/`.

## Verdict

**Partially functional.** The shared safety gate, the state-derived transfer id,
the daily intake cap and the donation-standing neutralizer all exist and are
wired. One economic leak remains: donated standing that lands *below* the
neutral 50 line is still priced into NAV, so a gift to a low-standing neighbour
books a NAV credit. There is also a secondary cap/mirror mismatch and an
ordering bypass on the refused-lot disposal path.

- Technical result: safety and replay gates work; NAV neutrality is incomplete.
- Economic result: most laundering is blocked; a below-neutral donation still
  converts a gift into NAV.

## Index

| Document | Covers |
| --- | --- |
| `stage-safety-gate.md` | shared `lotConsumptionBlock` at the donation boundary |
| `stage-transfer-replay.md` | `deriveDonationTransferId` and duplicate rejection |
| `stage-intake-cap.md` | `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` per day |
| `stage-score-neutrality.md` | `environmentalQualityBreakdown` neutralization |
| `findings-and-fixes.md` | ranked findings with fixes and regressions |
| `verification.md` | evidence, queries, limits |

## Evidence summary

Critical: 0 · High: 0 · Medium: 1 · Low: 2.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime: **not re-probed**. Evidence is
`source-verified` by file:line reads.

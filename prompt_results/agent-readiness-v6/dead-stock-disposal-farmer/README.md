# Dead-stock and disposal farmer — audit index (69)

Source-first audit of `prompts/scenario-prompts/69-dead-stock-disposal-farmer.md`.
Runtime **not re-probed** (no tests/lint/typecheck/dispatcher/shell); claims are
**source-verified**, **committed-artifact**, or **historical**. Writes only
under `prompt_results/agent-readiness-v6/dead-stock-disposal-farmer/`.

Run parameters: none executed (intended seed example `--seed 1`, 365-day
horizon). Ruleset note: prompt frames `standard` vs `realism_v1` compounding
gating — current source has **one** mode (`README.md:13`, `resolveRunConfig`);
compounding is always-on (stage 4), so DS-03’s gate is stale but its disclosure
residual remains.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** single-death prompt disposal works source-to-source
  (deaths → observation/preview → either dispose door → shared `dispose` care
  duty → Night clocks stop; waste/predation gates read the same duty). But
  completion semantics are broken at scale: one disposal clears a whole
  batched Night death movement regardless of head, same-day disposal does not
  pair in compounding paths while observation says “disposed”, disposal proof
  evaporates after 20 care tasks, and the two method doors price/factor the
  same act incompatibly.
- **Economic viability:** **Not verifiable** from source alone. Traced prices
  make `husbandry_task render` (7500c timely) strictly dominated by
  `manage_predation render` (1800c, disease factor 0.75); compounding is a
  flat per-herd charge (≤30000c) independent of carcass head count. No
  365-day profit claim is made.

## Documents

| Stage (§3) | Doc | Verdict |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Partially functional |
| 2 Deadlines | [02-deadlines.md](02-deadlines.md) | Partially functional |
| 3 Method choice | [03-method-choice.md](03-method-choice.md) | Partially functional |
| 4 Compounding | [04-compounding.md](04-compounding.md) | Partially functional |
| 5 Pathogen risk | [05-pathogen-risk.md](05-pathogen-risk.md) | Partially functional |
| 6 Inspection | [06-inspection.md](06-inspection.md) | Partially functional |
| 7 Profit | [07-profit.md](07-profit.md) | Not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Guardrail honoured: DS-01 (both handlers write shared `dispose` duty) and
DS-02 (`buildObservation` disposal slice) were re-confirmed at current symbols
and not re-reported as wholly open — residual pairing/disclosure defects are
filed as new findings. DS-03 gate re-scoped (stage 4); DS-04 re-confirmed in
substance and extended (two Night inspection chargers, stage 6).

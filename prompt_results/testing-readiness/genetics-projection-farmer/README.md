# Testing prompt: The genetics-projection farmer

Audit report for `prompts/testing_prompts/23-genetics-projection-farmer.md`.
Re-derived on 2026-12-29 from the current source and a fixed-seed (`seed = "1"`,
local dispatcher, no model provider) runtime probe.

## Verdict

**All findings resolved; no projection-driven mutation or economic exploit.**
Re-verified on 2026-12-31 against the current source and the seed-1 harness.
Projection and recommendation calls still change nothing in state, head count,
ledger or NAV, and live mortality still settles through `settleMortality` with a
real ledger write-off. The four audit findings are now implemented and verified:

- F1 `get_genetics` schema publishes `cullRate`/`mortalityRate`/`growthRate`
  (0..1) and candidate-array `sires`/`dams`; out-of-range rates and non-array
  candidates are rejected.
- F2 `assertStateInvariants` bounds every herd `head` by a per-species
  state-integrity ceiling and rejects non-safe-integer/negative values.
- F3 `survivorsAfterDays` is re-exported from `livestock.ts` alongside
  `cohortSurvivorProjection`.
- F4 `manage_livestock action=genetics|mating_plan` and `get_genetics` refuse
  non-breedable herds with a `buy_livestock` hint; breedable herds still receive
  advisory recommendations against unchanged state.

See `findings-and-fixes.md#implementation-status-2026-12-31` and
`verification.md#implementation-verification-2026-12-31`. The 2026-12-29 audit
evidence below is retained as historical.

## Evidence summary

| Check | Result | Evidence |
|---|---|---|
| No mutation from projection | pass — state hash unchanged on all projection/recommendation calls | `runtime-probed` |
| Curves stay separate | pass — tick lost 3 head via `settleMortality`; projection expected 59.988 | `runtime-probed` |
| Timed interventions only | pass — only `advanceHerdGestation` and `advanceReproductionNight` write composition | `source-verified` |
| Inventory truth | pass — NAV reconciled (`differenceCents: 0`), livestock bucket 45,600 matches herd | `runtime-probed` |
| Evidence class discipline | pass — all claims labelled `source-verified` or `runtime-probed` | audit |

## Report contents

- [verification.md](verification.md) — anchors, probe harness and captured facts
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes
- [01-genetics-projections.md](01-genetics-projections.md) — genetics projection seam
- [02-survivor-projection.md](02-survivor-projection.md) — survivor/mortality projection seam
- [03-tick-authority.md](03-tick-authority.md) — tick and reproduction authority seam
- [04-inventory-truth.md](04-inventory-truth.md) — inventory/NAV truth seam

## Method

- Seed `"1"`; calls made through `createSession` / `invokeTool` in
  `src/farmbench/runner/dispatcher.ts` plus direct calls to the pure helpers.
- Evidence classes used: `source-verified` and `runtime-probed` only.
- No `src/`, test, catalog, config, or `lat.md/` file was modified; no live model
  provider was called.


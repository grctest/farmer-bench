# Testing prompt: The genetics-projection farmer

Audit report for `prompts/testing_prompts/23-genetics-projection-farmer.md`.
Re-derived on 2026-12-29 from the current source and a fixed-seed (`seed = "1"`,
local dispatcher, no model provider) runtime probe.

## Verdict

**No projection-driven mutation or economic exploit (hold).** Projection and
recommendation calls change nothing in state, head count, ledger or NAV; live
mortality settles through `settleMortality` with a real ledger write-off. Two
non-exploitable gaps exist in the tool/invariant surface:

- `get_genetics` schema omits the documented `cullRate`/`mortalityRate`/`growthRate`
  inputs and types `sires`/`dams` as numbers (medium).
- `assertStateInvariants` accepts a rounded/inflated whole-number head on an
  un-housed herd (medium/low).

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


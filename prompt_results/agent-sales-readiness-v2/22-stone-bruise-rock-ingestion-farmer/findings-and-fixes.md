# Findings and fixes - 22 stone / bruise / rock ingestion

## F22-1 - One rock ingestion can post two repair charges

- **Severity:** Medium
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/crop-completion-harvest.ts:267-320` (probabilistic
  `8_500 * stoneLoad` repair plus condition loss when `damageCostCents > 0`) and
  `:322-339` (unconditional `rockOutcome.damageCostCents` repair).
- **Why it matters:** both blocks are triggered by the same `rockOutcome.damageCostCents > 0`
  event. A single uncaught strike can debit repairs twice, over-penalising the agent and making
  the documented repair cost hard to predict. The first block is additionally a separate
  RNG-gated stone-bruise charge, so the two may be intentional - but the overlap is undocumented.
- **Fix:** post one charge per cause. Either fold the stone-damage roll into
  `rockIngestionOutcome` (one returned cost) or label the two postings distinctly and gate the
  second on `damageCostCents` not already consumed.
- **Positive regression:** one uncaught rock strike with stone load 2 posts exactly one repairs
  entry and its sum equals the documented damage constant (plus any explicitly labelled wear).
- **Negative regression:** an engaged rock trap posts zero repairs and zero downtime.

## F22-2 - Stale prompt/doc reference to `crop-completion.ts` for stone and rock wiring

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/crop-completion.ts:1670`, `:1768` (only forwards
  `rockTrapEngaged`) vs `src/farmbench/engine/crop-completion-harvest.ts:692-697`, `:857-873`.
- **Why it matters:** an auditor or agent following the cited file sees no stone/rock call and may
  wrongly conclude the helpers are dead.
- **Fix:** update the reference in `lat.md`/prompt docs to `crop-completion-harvest.ts`.
- **Positive regression:** documentation link resolves to the file that actually calls both helpers.
- **Negative regression:** `lat check` flags a wiki link to a section that no longer owns the wiring.

## F22-3 - Stone dockage is not stored or itemised on the lot

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/crop-completion-harvest.ts:1312-1322` (folded into
  `harvestedQuantity`), no `stoneDockagePct` lot field.
- **Why it matters:** the agent cannot attribute a lower yield to stone load vs other losses after
  harvest, which hides the payoff of a picker pass.
- **Fix:** write `stoneDockagePct` (and the stone load it came from) onto the harvested lot for
  observation and settlement reporting.
- **Positive regression:** a stony lot shows the same dockage share that reduced its quantity.
- **Negative regression:** a clean field shows zero stone dockage.

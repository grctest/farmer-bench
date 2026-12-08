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
- **Re-verified:** `crop-completion-harvest.ts:267-320` still posts `8_500 * max(1, stoneLoad)`
  plus a condition loss gated on `rockOutcome.damageCostCents > 0` and an RNG roll, and
  `:322-339` still posts `rockOutcome.damageCostCents` for the same outcome; both post
  `repairs` debit / `cash` credit (source-verified). `rockIngestionOutcome` is
  `harvest.ts:517-528` (25,000 c damage, 2 days downtime). Severity Medium retained: the
  overlap can roughly double the documented 25,000 c bill on a stony field.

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
- **Re-verified:** `crop-completion.ts:1663-1671` still takes `rockTrapEngaged` as an argument and
  `:1760-1769` forwards it to `applyHarvestCompletion`; the actual helper calls remain in
  `crop-completion-harvest.ts:692-697` and `:857-864` (source-verified).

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
- **Re-verified:** `crop-completion-harvest.ts:1298-1322` builds the lot with
  `harvestedQuantity` multiplied by `(1 - stoneDockage)` but no `stoneDockagePct` field; the
  only stone-related lot inputs are `bruisePct`/`birdDamagePct` (source-verified absence).

## New findings (enhancement pass)

None. The area was swept around the cited symbols (`stoneBruiseDockagePct`,
`stoneDamageProbability`, `rockIngestionOutcome`, `applyHarvestDowntime`) and no additional
defect met the evidence standard. Two things were examined and judged intentional:
`stoneQualityFactor` feeds the per-unit value while `stoneDockage` feeds quantity, which
`lat.md/enterprise-economics.md:57` documents as the class/compaction/stone yield fold plus a
separate harvest dock; and `completeReadyRepairs` (`machinery-system.ts:1033-1059`) correctly
clears the `outOfService`/`partsStatus`/`workshopJobId` seam once `readyTick` elapses.

## Enhancement pass summary

| ID | Disposition | Severity |
|---|---|---|
| F22-1 | Confirmed (double repair posting still live) | Medium |
| F22-2 | Confirmed (stale file reference still in prompt/docs) | Low |
| F22-3 | Confirmed (no stone dock field on the lot) | Low |

Counts: 3 confirmed, 0 corrected, 0 invalidated, 0 new. No Critical/High finding.

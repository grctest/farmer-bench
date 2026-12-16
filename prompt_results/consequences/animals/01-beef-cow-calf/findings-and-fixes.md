# Findings and fixes - beef cow-calf

Severity: Critical / High / Medium / Low. All findings **source-verified**; no runtime probe.
Shared livestock findings also apply to the other animal prompts (cross-referenced).

## Resolved since prior audit

- Prior "disposal compounding posts once per outstanding death set, not nightly": **still open**
  in a narrower form. `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`
  now keys settlement per death movement (`disposalCompoundedMovementIds`) and runs every Night
  from `src/farmbench/engine/finance/lifecycle-night.ts`, but once a movement's key is settled the
  herd skips forever even as `staleDisposalClock` daysLate grows. The charge is one-shot, not
  compounding (see FB-05).
- Prior "`enableDisposalCompounding` is declared but unread": **still open**. The field is
  declared on the input interface (`livestock-husbandry.ts`) but never read.

## FB-01 (Medium) - Beef cull class ignores disease, health and lameness

- **Where**: `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`, generic fallback branch
  (after the dairy/sheep/sow/feedlot/layer/broiler branches).
- **Evidence**: the branch computes only `openTooLong` (`breeding.status === 'open' && daysOpen > 90`)
  and `poorCondition` (`conditionScore <= 2`). `herd.disease`, `healthPct < 70` and the bounded
  lameness score are not read, unlike the sheep/dairy/feedlot branches. A sick thin-but-condition-3
  cow therefore quotes `prime`.
- **Persisted before/after**: no state mutation (read-only classification); the quote and the
  `manage_livestock action=sell` cull price differ.
- **Ledger/NAV effect**: overstated cull quote / NAV for a diseased cow; the withdrawal gate still
  blocks the actual sale.
- **Fix**: mirror the sheep branch - mark cull when `herd.disease !== undefined`, `health < 70`
  or `opts?.lamenessScore >= 2`, and publish the reason.
- **Positive regression**: healthy bred beef cow -> `prime`. **Negative**: cow with `disease`
  set and health 55 -> must not be `prime`.

## FB-02 (Medium) - Manure handling wage posted for swine only

- **Where**: `src/farmbench/engine/livestock-tick.ts` Night block
  `if (night && herd.speciesId === 'swine' && headAfterFox > 0)` posting
  `MANURE_HANDLING_CENTS_PER_HEAD_DAY * head` to `labor`/`cash`; constant
  `src/farmbench/engine/livestock-constants.ts#MANURE_HANDLING_CENTS_PER_HEAD_DAY`.
- **Evidence**: the preceding comment says the per-head handling wage is posted at Night for the
  accrual, but the guard admits only swine. Beef, dairy, sheep, poultry and feedlot accrue manure
  kilograms without the published handling cost.
- **Persisted before/after**: `herd.manureKg` accrues; no labor ledger entry for non-swine.
- **Ledger/NAV effect**: understated upkeep cost (higher net income) for every non-swine herd.
- **Fix**: apply the guard to all species with positive head (or document swine as intentional
  and rename the constant).
- **Positive regression**: swine herd posts the wage. **Negative**: beef herd with manure
  accrual must post the same per-head wage.

## FB-03 (Low) - Pen-cleaning overdue is feedlot-only

- **Where**: `src/farmbench/engine/care.ts#penCleaningDueDays` starts with
  `if (herd.speciesId !== 'feedlot') return null;`.
- **Evidence**: the function is used by `careStatus` and
  `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`; beef/dairy/swine/poultry pens
  never raise the `pen_cleaning_due` reason or the species alert even though `pen_cleaning` is a
  generic husbandry action.
- **Fix**: remove the species guard (keep the bedding-stamp interval), or add a per-species
  interval map and document it.
- **Positive regression**: feedlot overdue bedding raises the alert. **Negative**: beef pen
  with bedding 10 days stale also raises it.

## FB-04 (Low) - Colostrum counters reset only at the next birth

- **Where**: `src/farmbench/engine/livestock-nutrition.ts#resetColostrumForYear`, called only from
  `#recordHerdBirth`.
- **Evidence**: the doc comment claims the counters clear "when the birth year rolls over", but no
  year-boundary caller exists; a herd that never calves again keeps last year's
  `newborns`/`calvesFed`/`calvesMissed`.
- **Fix**: call `resetColostrumForYear` from the Night herd tick at year rollover (or from the
  persistence migration), keeping `lastBirth*` intact.
- **Positive regression**: new birth resets counters. **Negative**: day-365 rollover with no birth
  resets the counters but keeps the reserve and birth stamp.

## FB-05 (Medium) - Disposal compounding is one-shot per death movement

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`; caller
  `src/farmbench/engine/finance/lifecycle-night.ts`.
- **Evidence**: `keys.every((key) => settled.has(key))` skips a herd once every outstanding death
  movement has been charged. `disposalCompoundCharge(stale.daysLate)` is evaluated once; later
  Nights with a larger `daysLate` post nothing. The persisted set is capped at
  `MAX_DISPOSAL_SETTLEMENT_KEYS` (512).
- **Ledger/NAV effect**: the design's compounding-toward-cap cost is understated; the reference
  scenario charges the first-night fine only.
- **Fix**: key by `(movementId, dayOrdinal)` and post the incremental charge, or store
  `lastChargedOrdinal` per movement and charge `charge(daysLate) - charge(lastDaysLate)`.
- **Positive regression**: first stale night posts `charge(1)`. **Negative**: the next stale night
  posts the delta to `charge(2)`, not zero; replay of the same day posts nothing.

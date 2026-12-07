# Findings and fixes — feedlot cattle

Ranked Critical / High / Medium / Low. No Critical or High finding was established from source.

## Resolved since prior audit

No prior `prompt_results/consequences/animals/02-feedlot-cattle/` report exists in this
workspace, so there is nothing to mark resolved or still-open.

## F-01 — Disposal compounding runs unconditionally despite an opt-in contract

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/finance/lifecycle-night.ts:51`
  (`advanceDisposalCompounding`), `src/farmbench/engine/livestock-husbandry.ts:1675`,
  flag field at `src/farmbench/engine/livestock-husbandry.ts:54`
- **Why it matters:** `lat.md/livestock-systems.md:79` says compounding is gated by
  `enableDisposalCompounding` and that standard runs post nothing. The Night close calls
  it unconditionally and the flag has no live reader, so a standard feedlot run can post
  the geometric disposal fine and seed an enteric outbreak the design says is opt-in.
- **Exact fix:** guard the call in `lifecycle-night.ts` on the persisted flag; otherwise
  publish only `disposalCompoundingPreview`. Or remove the dead flag and correct the doc.
- **Positive regression:** flag unset + stale carcass → no `fines` entry, preview > 0.
- **Negative regression:** flag set + same carcass → exactly one keyed `fines` debit; a
  Night re-run adds nothing.

## F-02 — Pen-cleaning due alert ignores manure load

- **Severity:** Low
- **Evidence class:** source-verified (needs runtime confirmation)
- **File/symbol:** `penCleaningDueDays` (`src/farmbench/engine/care.ts:348-356`) vs.
  `penManureKgPerDay` (`src/farmbench/engine/grazing.ts:595`)
- **Why it matters:** `penCleaningDueDays` is computed only from `daysSinceBedding`, and
  both `bedding` and `pen_cleaning` stamps share the same `lastBedding*` clock
  (`care.ts:561-563`). Fast manure accrual in a crowded pen can raise pathogen pressure
  and cleanup cost while the "cleaning due" reason stays silent if no bedding stamp ages.
- **Exact fix:** fold persisted manure load (`penManureKgPerDay` × head × days) into the
  due-days computation, or emit a separate `MANURE_BUILDUP` alert tied to
  `remove_manure`.
- **Positive regression:** overdense pen accrues manure for 7 days without a bedding task
  → cleaning-due alert fires and names `remove_manure`.
- **Negative regression:** clean pen below the load threshold → no alert.

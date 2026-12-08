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
- **Re-verified:** `finance/lifecycle-night.ts:51` calls `advanceDisposalCompounding`
  unconditionally; the field at `livestock-husbandry.ts:54` is now documented as legacy
  and unread (`:50-53`) and the function docblock says compounding always runs
  (`:1667-1669`), while `lat.md/livestock-systems.md:79` still describes an opt-in gate.
  (source-verified)
- **Exact fix:** guard the call in `lifecycle-night.ts` on the persisted flag; otherwise
  publish only `disposalCompoundingPreview`. Or remove the dead flag and correct the doc.
- **Improved fix:** the same three reports propose this edit to the same shared file, so
  apply it once with a single owner; if gating is restored, also fix the cash-clamp
  truncation and newest-death pricing recorded as NEW-01/NEW-02 in
  `prompt_results/consequences/animals/01-beef-cow-calf/findings-and-fixes.md`, because
  the same function settles those cases wrongly even on opt-in runs.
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
- **Re-verified (scope expanded):** `penCleaningDueDays` returns `null` for every
  non-feedlot species and whenever `daysSinceBedding` is `null` (`care.ts:352-355`), so a
  feedlot herd that was never bedded never gets a pen-cleaning reason no matter how much
  manure it stores. `remove_manure` records the `clean` care task
  (`registry-livestock.ts:3171`), and `clean` shares the `lastBedding*` clock
  (`care.ts:561-563`), so a manure removal also resets the bedding-staleness debit
  (`care.ts:467-473`) and the pen-cleaning clock without any bedding being replaced.
  (source-verified)
- **Exact fix:** fold persisted manure load (`penManureKgPerDay` × head × days) into the
  due-days computation, or emit a separate `MANURE_BUILDUP` alert tied to
  `remove_manure`.
- **Improved fix:** do both, and keep bedding and manure clocks separate: emit
  `MANURE_BUILDUP` from persisted `herd.manureKg`/`penManureKgPerDay` (not from
  `lastBedding*`), and stop `remove_manure` from stamping `lastBedding*` (record a
  distinct `manure_removed` stamp or none). Regression risk: other consumers of
  `lastBedding*` (welfare bedding component, `beddingStalenessPenaltyPerDay`,
  `careStatus` reasons) change together, so a test must assert that removing manure no
  longer clears bedding penalties while a real bedding task still does.
- **Positive regression:** overdense pen accrues manure for 7 days without a bedding task
  → cleaning-due alert fires and names `remove_manure`.
- **Negative regression:** clean pen below the load threshold → no alert.

## Enhancement pass summary

| ID | Original severity | Disposition | Note |
|---|---|---|---|
| F-01 | Medium | Confirmed | Shared with 01-beef and 03-dairy F-01; one fix owner |
| F-02 | Low | Corrected | Scope expanded: feedlot-only, null-bedding blind spot, `remove_manure` resets bedding clock |

Counts: confirmed 1 / corrected 1 / invalidated 0 / new 0. Runtime was not re-probed;
all dispositions are source-verified.

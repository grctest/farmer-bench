# Findings and fixes

Fixed setup for all findings: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

No Critical or High findings were source-established. The lease surface is real and settled in source; the items below are correctness/observability drift, not a dead core loop.

## F-80-1 (Medium, corrected impact) — Termination-notice year is persisted but never consulted

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/leases.ts#give_lease_notice` (lines 1819-1830), `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` (lines 1407-1411, 1433-1435, 1449), `LeaseAgreement.noticeYearIndex`.
- **Why:** `give_lease_notice` writes a year-stamped key `lease_notice:<id>:<day>:<yearIndex>` plus a legacy key, and renewal writes `noticeYearIndex`. But `renewLeasesOnNoticeDay` finds the *first* matching entry and parses only `split(':')[2]` (the day); it never compares the notice year to the term being renewed. The entry is only cleared at renewal/termination, so a notice filed after the day-185 renewal of term N survives into term N+1 and is read as a term-N+1 notice. Because notices can only be filed on the current day, a surviving notice has day > 185 and therefore reads as untimely rather than falsely terminating, which bounds the impact; it can still suppress a valid later timely notice and mislead `get_lease_status`.
- **Re-verified (source-verified):** `renewLeasesOnNoticeDay` (`src/farmbench/engine/lease-engine.ts:1407-1411`) still finds the first `lease_notice:<leaseId>:` entry and parses only `split(':')[2]`; the year-stamped key is written at `src/farmbench/tools/registry/leases.ts:1821-1822` and `noticeYearIndex` is written at `lease-engine.ts:1449` but read nowhere (`grep noticeYearIndex`).
- **Correction to the impact:** the "can suppress a valid later timely notice" claim is wrong - `give_lease_notice` replaces every prior entry for the lease (`leases.ts:1824-1830`), so a fresh notice cannot coexist with a stale one. The real impact is worse than "bounded": a stale day-200 notice read at the next day-185 renewal makes `leaseRenewsAutomatically` return false (`lease-engine.ts:678-680`), and the termination branch also fails (`:1462`), so the term is neither renewed nor terminated - the lease is left in limbo and `get_lease_status` reports the stale day.
- **Exact fix:** in `renewLeasesOnNoticeDay`, parse the optional fourth segment and ignore entries whose year does not equal the term's `yearIndex` (or the agreement's `noticeYearIndex`); mirror this in `leaseNoticeStatus`/`get_lease_status`. Keep the legacy 3-segment key for compatibility but treat it as belonging to the current term only, and always clear both keys once consumed.
- **Fix assessment:** valid target. Add the limbo case (stale notice, no fresh notice) to the regression list.
- **Positive regression:** file a notice on day 200 of year 0; at day 185 of year 1, file a timely notice on day 100. Renewal must terminate the year-1 term and must not attribute the year-0 day-200 notice.
- **Negative regression:** file a timely notice on day 100 of year 0; renewal at day 185 must still terminate and clear the entry so year 1 is unaffected.

## F-80-2 (Low) — `lease_pasture` echoes honored rate inputs as `ignoredArgs`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/leases.ts#lease_pasture` (lines 1210-1214, 1430-1435).
- **Why:** `ignoredArgs` is built from the mere presence of `rateCentsPerAcre`, `rateCentsPerAum` and `animalUnitMonths`, but those inputs are in fact used to price the lease (`grazingLeaseCents`, `clampAnimalUnitMonths`, `clampLeaseRentPerAcreCents`). An agent reading the result is told its pricing inputs were ignored, which is false and invites it to retry or distrust a correct settlement.
- **Exact fix:** compute `ignoredArgs` from inputs that were actually discarded (none of these three on the success path), or report them under an `appliedArgs` field instead.
- **Positive regression:** call `lease_pasture` with `animalUnitMonths` + `rateCentsPerAum`; assert `annualRentCents` equals the AUM-priced rent and `ignoredArgs` does not name either input.
- **Negative regression:** call `lease_pasture` with both a per-acre and a per-AUM basis; assert the `VALIDATION_ERROR` "not both" path is unchanged.
- **Re-verified (source-verified):** `ignoredArgs` is still built from the mere presence of `rateCentsPerAcre`, `rateCentsPerAum` and `animalUnitMonths` (`src/farmbench/tools/registry/leases.ts:1210-1214`), while all three feed `clampAnimalUnitMonths`/`clampGrazingRatePerAumCents`/`clampLeaseRentPerAcreCents` and `grazingLeaseCents` (`:1250-1291`; `src/farmbench/engine/parcel-transfers.ts:228`). Fix assessment: valid as written; also check no schema test asserts the current `ignoredArgs` list.

## F-80-3 (Low) — Current implementation-map documents cited by the prompt are absent

- **Evidence class:** source-verified (filesystem).
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`.
- **Why:** the prompt directs the auditor to treat these as the current implementation map, but none exists in this checkout (`lat.md/` contains no such files). Prior-audit status can therefore only be reconstructed from source, and any finding id preserved from those files is historical.
- **Exact fix:** restore the four documents under `lat.md/`, or update the prompt's current-map list to the documents that actually exist.
- **Positive regression:** `lat locate "remediation state"` resolves to an existing section.
- **Negative regression:** a prompt that cites a non-existent doc must not be treated as evidence that the doc's claims are current.
- **Re-verified (source-verified, filesystem):** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are all absent from this checkout (`glob lat.md/{agent-readiness,remediation-state,code-quality-improvements,navigation}.md` -> no files), while `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` do exist. Fix assessment: valid; restoring the docs is outside the audit's allowed edit scope, so the prompt's map list is the practical fix.

## Enhancement pass summary

| Finding | Disposition | Basis |
|---|---|---|
| F-80-1 | Corrected (impact) | Year segment ignored at `lease-engine.ts:1407-1411`; stale notice blocks renewal rather than suppressing a fresh one |
| F-80-2 | Confirmed | `ignoredArgs` lists honoured pricing inputs at `leases.ts:1210-1214` |
| F-80-3 | Confirmed | Four prompt-cited lat docs do not exist |

Counts: confirmed 2 / corrected 1 / invalidated 0 / new 0.

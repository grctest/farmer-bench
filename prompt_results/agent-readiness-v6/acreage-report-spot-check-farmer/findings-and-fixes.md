# Findings and fixes

## AR-1 (High) — Two FSA deadline authorities (prior A-01)

- **Where:** `src/farmbench/engine/programs.ts#FSA_ENROLMENT_DEADLINE_DAY` (123) and `#fsaEligibility` (338-345); `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_RULES` (286) and `#fsaSignupOpen` (298); `src/farmbench/tools/registry/programs.ts#programsToolEntries` (177-178, 1174, 1228-1242).
- **Why:** reads publish a day-30 enrolment deadline and a 185-day payment lag, while the live election gate accepts day 259-345 (`fsaElectionDeadlineFor`) and `fsaEligibility` is then satisfied by substituting the day-30 constant (`enrolledDay: signupBasis ? FSA_ENROLMENT_DEADLINE_DAY : enrolledDay`). `fsaElectionDayFor` also rewrites a signup-window election day to 30.
- **Effect:** the agent sees a contradictory calendar; the gate passes for next-year elections by pretending the enrolment happened on day 30, and a report filed after day 137 can never be made during signup.
- **Fix:** publish one authority: either the signup window governs and reads report 259-345 with the payment date derived from it, or the day-30 basis governs and the signup gate stops accepting later days. Remove the day substitution in eligibility.
- **Positive regression:** an election on day 300 is either refused with the day-30 deadline or accepted with a receivable due date that follows the window, and the readout agrees with the handler.
- **Negative regression:** an election on day 31 outside the window is still refused.

## AR-2 (Medium) — Acreage filing is caller-asserted

- **Where:** `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`file_acreage_report`, 1923-2055).
- **Why:** any positive `filedAcres` is accepted for a crop with no base or planted evidence; the payment-day spot check is the only validation.
- **Effect:** a sloppy report is costless until day 215, and a report differing by ≤5% from a base-acre fallback passes.
- **Fix:** at filing, compare against `fsaPlantedAcresForCrop` and return a warning (or `ACREAGE_OUT_OF_TOLERANCE`) with the evidence source.
- **Positive regression:** filing 200 acres for a crop with 100 planted acres warns with the variance.
- **Negative regression:** filing within 5% passes.

## AR-3 (Medium) — Document evidence is caller-supplied

- **Where:** `src/farmbench/tools/registry/programs.ts#programsToolEntries` (`close_program_documents`, 1869-1910); `src/farmbench/engine/programs.ts#programDocumentClosureStatus` (835).
- **Why:** `documents` is a caller list; only `acreage_report` and crop proof-of-loss entries are cross-checked.
- **Effect:** an agent can close a document set by naming documents it never produced.
- **Fix:** require each document to have an engine-produced source (field event, filing key, report) before it is marked filed.
- **Positive regression:** naming an unsupported document leaves the closure incomplete.
- **Negative regression:** a real acreage report still closes.

## AR-4 (Medium) — Spot-check evidence ignores zones and partial harvest

- **Where:** `src/farmbench/engine/programs.ts#fsaPlantedAcresForCrop` (1139-1170).
- **Why:** standing and history sum `field.acres` for any matching field, even when only a zone is planted or only part was harvested.
- **Effect:** over-filed reports can pass the 5% spot check; under-filed zoned farms can be penalised for acres they planted.
- **Fix:** sum zone acres when zone stands/history exist and harvest-completed acres where recorded.
- **Positive regression:** a one-zone planting of a 100-acre field does not count as 100 planted acres.
- **Negative regression:** a fully planted field still counts its full acres.

## AR-5 (Low) — Eligibility hides the deadline contradiction

- **Where:** `src/farmbench/tools/registry/programs.ts#programsToolEntries` (1236-1243).
- **Why:** the handler passes the day-30 constant into `fsaEligibility` whenever the signup window is open.
- **Fix:** pass the actual recorded election day and reconcile the authorities (AR-1).
- **Positive regression:** eligibility reflects the real election day.
- **Negative regression:** a late election is still refused by the gate.

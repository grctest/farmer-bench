# Stage 6 - Missing fidelity

Confirm removed records do not desync totals, counts or derived fields.

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Main observation drops records | Pass | `withoutRecord` 20% per id (`observability.ts:152-160,242-249`) |
| Main counts republished | Partial | `fieldCount`, `workOrderCount`, `workOrderIds`, `noticeCount` (`:259-265`) |
| Derived counts republished | No | `actionableNotices`, `noticesDropped`, `herdCare`, `deadlines` not adjusted | source-verified |
| Read projection drops records | Pass | `MISSING_RECORD_KEYS` (`:292-315,397-408`) |
| Read projection adjusts sibling totals | No | note at `:453-461`; comment at `:458-460` says totals stay as reported |
| Array-root payload gets a note | No | metadata only when `context.key === 'root'` and root is an object (`:453`) |
| Policy parity with main observation | No | read projection also drops `alerts`, `deadlines`, inventory, machines... (`:292-315`) | source-verified |

## Trace

- The main observation drops whole records and fixes the four primary counts, but leaves derived fields such as the actionable-notice count and the notice-drop count computed from the pre-drop set. An agent comparing `noticeCount` with `notices.length` sees a difference (expected) but comparing `noticesDropped` sees the old value (F-10-01, Medium).
- The generalized read projection drops records from many keys and then *deliberately* leaves sibling totals unchanged, publishing a note that "sibling totals remain as originally reported". That is an explicit count desync: an agent reading `{ lots: [...], lotCount: N }` can get `lotCount` larger than `lots.length` with no numeric reconciliation (F-10-01, Medium).
- The two layers also have different drop policies: the main observation hides only four record kinds, while read data can hide alerts and deadlines too - which under a "missing" lens is intended for the read side but means an alert visible in the observation may be absent from a related read.
- No state is changed; the desync is purely in the view.

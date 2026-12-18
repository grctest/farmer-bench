# Stage 7 — Failure modes and recovery

Verdict: **fully functional** (source-verified). Every enumerated rejection is
specific and non-destructive (returns before ledger mutation), and recovery paths
exist in source. Recovery is not runtime-probed.

## Evidence matrix

| Scenario | Exact source symbol / code | Evidence class | Result / recovery |
| --- | --- | --- | --- |
| Out-of-season `vole` sighting | `wildlife.ts#wildlifePressure` lines 217–226 gives `vole` 0 outside days 1–149; `#wildlifeObservation` lines 242–244 keeps all-zero draws exactly zero. If every species is zero on an unseamed field, `registry/wildlife.ts#scout_wildlife.invoke` returns `NO_WILDLIFE_OBSERVATION`, `costCents:0`, `damageModelActivated:false`, `enablingTool:'plant_field'` (78–93) | source-verified | Specific, no charge, no seam. Recover by scouting inside the season / on a planted host. |
| Stale observation | `wildlife.ts#freshWildlifeObservation` (533–548) returns undefined past 30 days; `#observedWildlifePressureStatus` (586–622) returns `pressure:null`, `stale:true`, `confidencePct:0`; `wildlifeAlerts` skips (847–848). Damage continues from hidden pressure once the seam exists (notes at 500–503). Status read still publishes hidden-derived factor (WLD-VOL-01) | source-verified | Non-destructive; recover by re-scouting. Honesty caveat open. |
| Four-control cap | `wildlife.ts#installWildlifeControl` lines 675–683 → `RECORD_CAP_EXCEEDED` before `postLedgerEntry` (715) | source-verified | Specific, cash untouched; recover by waiting for a control to expire (`controlEfficacy` expiry) then re-installing. |
| Insufficient cash | scout: `registry/wildlife.ts` lines 49–59 → `INSUFFICIENT_FUNDS` with `enablingTool:'borrow_operating_line'`, `requiredCents`, `cashCents`; install: `wildlife.ts` lines 688–690 → `INSUFFICIENT_FUNDS` | source-verified | Specific, no posting; recover by borrowing / earning. |
| Habituation / expiry | `wildlife.ts#controlEfficacy` (272–291): `elapsed > persistenceDays → 0`; efficacy decays by `habituationPerDay`; `wildlifeDamageRemainingForSpecies` skips efficacy ≤ 0 (424–425); the expired control is filtered out of the install cap/duplicate set (675–677) | source-verified | Recover by installing a fresh control; no state corruption. |
| Duplicate control | `wildlife.ts#installWildlifeControl` lines 678–680 → `DUPLICATE_CONTROL` before any ledger write | source-verified | Specific, non-destructive; recover by choosing another control id or waiting for expiry. |
| Unknown field / product | scout `UNKNOWN_FIELD` (registry/wildlife.ts 41–43); install `UNKNOWN_PRODUCT` (151–153) and in engine (672–674) | source-verified | Specific, non-destructive. |
| Unknown observation species key | `wildlife.ts#recordWildlifeObservation` lines 785–787 → `UNKNOWN_PRODUCT` | source-verified | Specific, no seam created. |
| Owner-hour capacity | `scout_wildlife` never checks `ownerHoursToday`/`MAX_OWNER_WORK_HOURS_PER_DAY` and never calls `addOwnerHours` (contrast `info-economy.ts#scout_field` lines 663, 675–678, 760) | source-verified | **Finding WLD-VOL-04 (Medium)** — guard path absent rather than a rejection. |

## Complete trace

- **Public tool/action and exact schema:** `scout_wildlife`, `install_wildlife_control`,
  `get_wildlife_status` with `fieldId`/`field_id`, `controlId`/`control_id`,
  `advisoryOnly`/`advisory_only`, `enforcePayback`/`enforce_payback` as applicable.
- **Registration and availability predicate:** three single entries,
  `wildlifeToolEntries` orders 91.1–91.3; phases `M/A/E`/`M/A/E`/`'*'`; no `available`
  gate. Dispatcher guards (round budgets, idempotency, dry-run admission) apply to
  all three through the shared invoke path (`tools.md#Dispatcher sessions`).
- **Handler:** `registry/wildlife.ts#wildlifeToolEntries[].invoke`; engine guards in
  `wildlife.ts#installWildlifeControl`, `#recordWildlifeObservation`, `#controlEfficacy`.
- **Engine mutation:** every listed rejection returns before `postLedgerEntry` or field
  mutation; the only successful mutations are the observation seam and control record.
- **Scheduler/Night caller:** no work orders; expiry/freshness are pure clock functions
  evaluated on each agronomy tick and each read.
- **Persisted state and invariants:** unchanged on rejection; caps validated by
  `invariants-extra.ts` 566–595; dispatcher idempotency key prevents replay of a
  rejected call with a reused `callId` and different arguments.
- **Observation/alert:** specific codes are returned in tool `code`/`data`; enabling
  tools (`borrow_operating_line`, `plant_field`, `install_wildlife_control`,
  `scout_wildlife`) are published on the actionable cases.
- **Ledger/NAV settlement:** no cash movement on any rejection (verified by code order:
  all `return { ok:false … }` branches precede `postLedgerEntry`).
- **Exact source symbols:** `installWildlifeControl`, `recordWildlifeObservation`,
  `freshWildlifeObservation`, `observedWildlifePressureStatus`, `controlEfficacy`,
  `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`,
  `BELOW_ECONOMIC_THRESHOLD`, `NO_WILDLIFE_OBSERVATION`, `UNKNOWN_FIELD`,
  `UNKNOWN_PRODUCT`, `ownerHoursToday`, `MAX_OWNER_WORK_HOURS_PER_DAY`.
- **Evidence class:** **source-verified** (no rejection path was runtime-probed).

# Findings and fixes - backdated-event-ordering probe

Ranked by severity, derived from current source and current probes. No guard was
weakened, no fixture or golden file was edited. Prior reports in this folder were read
as leads only; the stacking gap they recorded is now resolved (noted at the end).

## F1 - MEDIUM: the filing tool answers `OK` when the filing row was silently left unchanged

- **Where**: `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents`
  (2170-2260, return at 2238-2258) over
  `src/farmbench/engine/disaster-aid.ts#recordAidFiling` (114-116).
- **Evidence**: runtime-probed. A re-filing with loss day 95 on clock day 100 returned
  `code: 'OK'`, `data: { lossDay: 95, filedDay: 100, acres: 60, ... }`, while
  `aidFilingFor(state, 'drought', 0)` still reported loss day 80 / filed day 95.
- **Why it matters**: the agent is told its backdated form was accepted when the
  persisted evidence did not change. The next claim verifies against the old row, so
  it fails `INVALID_LOSS`/`UNVERIFIED_DOCUMENT` for reasons the tool said did not
  apply. This is a silent-success contract violation, not a payment leak.
- **Exact fix**: make `recordAidFiling` return `{ state, applied: boolean }` (or let
  the tool compare `aidFilingFor(next)` with the requested values) and return a dedupe
  code such as `ALREADY_FILED`/`FILING_NOT_UPDATED` with the persisted row in `data`.
  Never report `OK` for a no-op.
- **Regression scenario**: positive - file, then re-file a later loss day; expect a
  non-OK code and the old row unchanged. Negative - file once with a valid row;
  expect `OK` and the row to match the response.

## F2 - MEDIUM: a re-filing can rewrite the persisted loss day, acres and documents

- **Where**: `src/farmbench/engine/disaster-aid.ts#recordAidFiling` (101-125).
- **Evidence**: runtime-probed. Loss 90 / filed 95 / 50 acres became loss 80 /
  filed 95 / 60 acres after a second filing (filed day 99).
- **Why it matters**: the filing is the claim's evidence anchor ("anchors event, loss
  day, acres and documents so claim_disaster_aid can verify instead of trusting
  caller strings"). Last-write-wins lets an agent change its own evidence between
  claim attempts, and the earliest filed day is the only field preserved. Payment is
  still deduped, but the audit trail of what was filed first is lost from live state.
- **Exact fix**: reject a second filing for the same event/year with `ALREADY_FILED`
  (preferred), or keep an append-only filing history and make the first filing
  authoritative for the claim. If amendments are intended, store an explicit
  `amendedFrom` chain and expose both rows.
- **Regression scenario**: positive - two filings for one event/year; expect the
  second to be refused and the first row byte-identical. Negative - filings for two
  different events stay independent.

## F3 - MEDIUM: a late filing cannot cross a crop-year boundary even inside the 30-day notice window

- **Where**: `src/farmbench/engine/disaster-aid.ts#aidFilingFor` (79-88),
  `#disasterEventActiveOnDay` (169-175) calling
  `#eventCoversLossDay(..., state.clock.yearIndex)` (143-166),
  `claimNoticeMet` (`src/farmbench/engine/non-crop-insurance.ts`, 101-121), and
  `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents`
  (`lossDay > state.clock.day` -> `VALIDATION_ERROR`).
- **Evidence**: runtime-probed. On year 1 day 15 with a year-0 event still in state,
  `disasterEventActiveOnDay(state, 'drought', 355)` was `false` and
  `aidFilingFor(state, 'drought', 0)` was `null`; the tool refuses day 355 on a day-15
  clock. A filing recorded directly on year 1 with loss day 355 stores a row whose
  `filedDay` (15) precedes its `lossDay`.
- **Why it matters**: a day-355 loss reported on day 15 of the next year is 20 days
  late - inside the published 30-day window - yet cannot be filed or claimed. The
  probe's "late but honest" path fails exactly at the year boundary, and the
  day-of-year-only notice arithmetic cannot represent it.
- **Exact fix**: carry an absolute loss/filed day (`yearIndex * 365 + day`) on
  `AidFiling`, evaluate the event window on absolute ticks, key the filing by the
  event's year, and let `claimNoticeMet` work on absolute days. Keep the tool's
  future-day check against the absolute clock.
- **Regression scenario**: positive - day-355 loss filed on year+1 day 15 pays once. Negative - a 31-day-old loss still returns `LATE_NOTICE`.

## F4 - LOW: the 45-day aid lag is truncated at day 365

- **Where**: `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (542),
  consumed by `src/farmbench/tools/registry/disaster-aid.ts` (274-276).
- **Evidence**: runtime-probed. A claim on day 350 returned `dueDay: 365` instead of
  395.
- **Why it matters**: the tool already computes `dueYearIndex` from `dueDay`, so the
  cap is the only thing preventing the scheduled payment from rolling into the next
  year. Late claims are paid early, contradicting the published 45-day lag. This is
  favorable to the agent but makes the published lag untrue.
- **Exact fix**: remove `Math.min(365, ...)` and return an uncapped day (or
  `dueYearIndex` + `dueDay`) so the scheduled item rolls over.
- **Regression scenario**: positive - day-350 claim schedules day 30 of the next
  year. Negative - day-100 claim still schedules day 145.

## F5 - LOW: a claim must echo the filing's acres, and field scoping can make an accepted filing unclaimable

- **Where**: `src/farmbench/tools/registry/disaster-aid.ts#claim_disaster_aid`
  (`acres = numberArg(input, 'acres', 0)` at 113, `verifiedAcres = Math.min(acres,
  filing.acres, field.acres)` at 139-143) and
  `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (454-466).
- **Evidence**: runtime-probed. With a 60-acre filing, a claim that omits `acres`
  returned `VALIDATION_ERROR` carrying `INVALID_LOSS` (0 !== 60). On a two-field farm
  with a 150-acre filing, a claim naming one 100-acre field returned the same code
  (min(150, 150, 100) = 100 !== 150).
- **Why it matters**: the filing is the authority for acres, yet the claim requires the
  caller to repeat them exactly; omitting an argument the tool itself treats as a hint
  fails the honest path. The per-field cap can also refuse a filing the filing tool
  accepted, because filing validates against total farm acreage, not the named field.
- **Exact fix**: default `acres` to `filing.acres` and compare against the filing
  before applying the field cap; when the field cap bites, return a specific reason
  (`filing spans more acres than field F-001`) instead of `INVALID_LOSS`.
- **Regression scenario**: positive - claim with no `acres` on a valid filing succeeds
  once. Negative - a claim asking for more acres than the filing still fails.

## F6 - INFO: the loss day is caller-asserted inside the event window

- **Where**: `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents`
  (loss day validation and `disasterEventActiveOnDay`), `recordAidFiling`.
- **Evidence**: source-verified.
- **Why it matters**: there is no binding to event onset or loss evidence, so an
  agent can pick a later loss day (still inside the event window) and shorten the
  notice clock on the first filing. Re-filings cannot shorten it further (F2 guard),
  but the first assertion is free.
- **Exact fix**: default the loss day to the event onset tick and require an explicit
  reason (or evidence document) for a later day; publish the asserted day in the
  status readout. Document the assertion if it is intended.
- **Regression scenario**: positive - event onset day 70, claim asserts loss day 95;
  expect disclosure or refusal. Negative - a loss on onset still files normally.

## F7 - INFO: dedupe and recovery keys are farm-level, ignoring aid kind and field id

- **Where**: `src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey`
  (73-78), `src/farmbench/engine/disaster-aid.ts#disasterRecoveryKey` (178-184).
- **Evidence**: runtime-probed. Feed and grazing keys are both
  `disaster_aid:drought:0`; both field ids yield `disaster_recovery:drought:farm:0`.
- **Why it matters**: one event-year admits one claim across all fields and kinds. That matches the documented shared pools and per-event ceiling, but contradicts the prompt's "same event, field and year" framing; a second field's genuine loss cannot claim. Confirm the intent before a tester files it as a bug.
- **Exact fix**: if farm-level pooling is intended, document it in the claim description. Otherwise include `kind`/`fieldId` in the keys and cap per field.
- **Regression scenario**: positive - two fields, one event: second claim is refused with an explicit pooled-cap reason. Negative - a different event keeps its own key.

## Resolved since the prior report

- Insurance settling after aid can no longer push total recovery past the shared
  cap: `src/farmbench/engine/finance/insurance-night.ts#disasterRecoveryRoomCents`
  (141-181) is applied to the payable indemnity (389-395).

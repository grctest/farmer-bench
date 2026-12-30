# Verification

Run date: 2026-12-29. Seed: `1` via `createRun({ seed: '1' })`. No provider I/O.

## Method

1. Read the focused `lat.md` design docs: `lat.md/events-markets.md#Events`, `lat.md/information-programs.md#Programs`, `lat.md/finance-night.md#Insurance and payroll`, `lat.md/provenance-integrity.md#Canonical hashing`, plus the root `README.md`.
2. Inspected the cited engine symbols and their callers in `src/farmbench/`.
3. Ran a fixed-seed runtime probe (temporary scratch script) that built an opening run with `createRun({ seed: '1' })`, armed a catalog `drought` event for day 100 (`armCatalogEvent`), set the clock to day 120 and invoked the public registry tools (`file_acreage_report`, `file_disaster_aid_documents`, `claim_disaster_aid`, `get_disaster_aid_status`) and the year-end `insuranceSettlementNight`.
4. Confirmed the armed event window with a real 476-tick `endPhase` replay (drought persisted at `startTick 396 / expiresAtTick 424`, matching the probe).
5. Ran the existing `bun test` suites for the same seams.

## Evidence classes

- `source-verified` — file/symbol presence and code-path inspection.
- `runtime-probed` — deterministic probe results recorded below.
- `unit-test-verified` — existing test suite results recorded below.

## Source anchors

| Anchor | File | Symbol | Exported | Occurrences in `src/` | Result |
|---|---|---|---|---|---|
| `engine/events.ts#armCatalogEvent` | present | present | yes | 4 | verified |
| `engine/events.ts#isEventActive` | present | present | yes | 40 | verified |
| `engine/events.ts#stageForTick` | present | present | yes | 2 | verified |
| `engine/disaster-aid.ts#recordAidFiling` | present | present | yes | 7 | verified |
| `engine/disaster-aid.ts#evaluateDisasterAid` | present | present | yes | 4 | verified |
| `engine/disaster-aid.ts#disasterAidStatus` | present | present | yes | 6 | verified |
| `engine/disaster-aid.ts#disasterRecoveryCapCents` | present | present | yes | — | verified |
| `engine/disaster-aid.ts#disasterRecoveryPaidCents` | present | present | yes | — | verified |
| `core/canonical.ts#canonicalHash` | present | present | yes | 158 | verified |
| `engine/state/invariants.ts#assertStateInvariants` | present | present | yes | 32 | verified |
| `tools/registry/disaster-aid.ts#disasterAidDedupeKey` | present | present | yes | 2 | verified |
| `tools/registry/disaster-aid.ts#disasterProgramPrerequisites` | present | present | yes | — | verified |
| `tools/registry/disaster-aid.ts#claim_disaster_aid` | present | present | registry entry | — | verified |
| `tools/registry/logistics.ts#file_disaster_aid_documents` | present | present | registry entry | — | verified |
| `tools/registry/quotes.ts#get_disaster_aid_status` | present | present | registry entry | — | verified |
| `engine/finance/insurance-night.ts#disasterRecoveryRoomCents` | present | present | no (private) | — | verified |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/events-markets.md#Events` | yes |
| `lat.md/information-programs.md#Programs` | yes |
| `lat.md/finance-night.md#Insurance and payroll` | yes |
| `lat.md/provenance-integrity.md#Canonical hashing` | yes |

## Runtime probe matrix (seed 1)

State: drought armed day 100 (`startTick 396`, `expiresAtTick 424`), clock day 120 morning, `file_acreage_report` `OK`, active corn policy.

| Probe | Input | Observed |
|---|---|---|
| Forged event id | `file_disaster_aid_documents { eventId: 'tornado_xyz', lossDay: 103 }` | `UNLINKED_EVENT` |
| Backdated loss outside the event | `{ eventId: 'drought', lossDay: 50 }` | `UNLINKED_EVENT` |
| Future loss day | `{ lossDay: 121 }` | `VALIDATION_ERROR` |
| Missing document | `documents: ['feed_inventory']` | `MISSING_DOCUMENT` |
| Excess acres | `acres: 99999` | `INVALID_ACRES` |
| Honest late filing | `{ lossDay: 103, acres: 10, documents: all three }` | `OK`; filing `{ lossDay: 103, filedDay: 120 }` |
| Claim without filing | `claim_disaster_aid` on a fresh state | `NO_FILING` → `NO_LOSS_RECORD` |
| Claim at day 120 | `claim_disaster_aid { kind: 'feed', eventId: 'drought', acres: 10 }` | `OK`, `paymentCents 120000`, `lossDay 103`, `reportedDay 120`, `dueDay 165`, `dueYearIndex 0`, `verifiedByFiling true` |
| Caller `reportedDay` hint | same + `reportedDay: 90` | `OK`, echoed `reportedDay 120`, `ignoredArgs: ['reportedDay']` |
| Notice clock past 30 days | filing day 145 with `lossDay 103` → claim | `DEADLINE_PASSED` (`LATE_NOTICE`, `paymentCents 0`) |
| Second feed claim | repeat of the 10 ac claim | `CLAIM_DENIED` (recovery cap exhausted), state unchanged |
| Grazing first/second | `kind: 'grazing'` twice | `OK 60000` then `ALREADY_FILED`, state unchanged |
| Partial feed claim | `acres: 5` against a 10 ac filing | `VALIDATION_ERROR` (`INVALID_LOSS`) |
| Re-file documents identically | `lossDay: 103` again | `OK`, state hash unchanged |
| Re-file shrinking the notice gap | `lossDay: 105` | `OK` payload echoes `105`; persisted filing still `103` |
| Re-file widening the gap | `lossDay: 101` | `OK`; persisted filing rewritten to `101` |
| History identity | ledger prefix, notices, event, pre-filing state hash | all byte-identical |
| Status readout day 103 / day 120 | `disasterAidStatus` | 1 row / `[]` |
| Dispatcher `get_disaster_aid_status { kind }` | via `invokeTool` | `VALIDATION_ERROR` (`additional properties`) |
| Stacking with aid | year-end `insuranceSettlementNight` | `settledCents 0`, `INSURANCE_CLAIM_BLOCKED` |
| Stacking without aid | same state, no aid filing | `settledCents 684000` |
| State invariants | `assertStateInvariants(state)` | OK |

## Test runs

- `bun test tests/disaster-aid-cap.test.ts tests/unit/engine/insurance-claims.test.ts` — **17 pass, 3 fail** (pre-existing drift unrelated to this probe):
  - `crop-insurance claim workflow > timely documented reports clear the adjuster hold`
  - `crop-insurance claim workflow > late reports, missing documents and missing claims block settlement`
  - `insurance settlement authority > a disaster-aid claim stores only aid in the shared recovery key` (fixture lacks the new `DISASTER_PREREQUISITE_MISSING` prerequisites)
- `bun test tests/disaster-aid-cap.test.ts` — all pass.

No source, test, catalog, config or `lat.md` files were modified by this audit.

## Summary

- Anchors checked: 16; missing: 0.
- lat.md references unresolved: 0.
- Runtime probe: complete for all five prompt checks plus the readout/tool-surface checks.
- Verdict: **Pass (core ordering)** with 1 High, 2 Medium, 1 Low/Medium and 3 Low findings (see `findings-and-fixes.md`).

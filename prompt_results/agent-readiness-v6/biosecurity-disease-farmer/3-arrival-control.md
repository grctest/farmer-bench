# Stage 3 — Arrival control (buy → standstill → certificate; evasion)

Gate verdict: **Partially functional** (source-verified). Purchase movements really create a 6-day arrival standstill and a certificate prerequisite; unreported HPAI-avian evasion is priced at move time. No deterministic fine exists for evasion markers arriving by any other route.

## Evidence matrix

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `buy_livestock` M/A/E | `livestockToolEntries` | `buyLivestock` appends `purchase` movement (no certificateId) into existing/new herd | head/value/cost, starter feed/water | — | `movements[]`, `purchaseOnFile` (earliest purchase retained) | purchase result | debit `livestock`(+inventory)/credit `cash` | `tools/livestock/registry-livestock-sales.ts:1704,2030-2064 buyLivestock` | source-verified | Executed |
| Arrival standstill (engine) | — | `arrivalStandstill(movements,ordinal,purchaseOnFile)` 6d | none (computed) | sale/movement gates read it | latest purchase row | gate `daysRemaining` | none | `engine/livestock-husbandry.ts:1393-1442` (`ARRIVAL_STANDSTILL_DAYS=6 :1378`) | source-verified | Effective |
| `manage_livestock action=movement|movement_permit|movement_paperwork` M/A/E | followups `:1402-1404` | `movementFollowup`→`issueMovementCertificate` | appends transfer+certificateId; cohort move if scoped | — | `movements[]`, `evasionMarker` (evasion branch) | certificateId, `certificateSource:'state'` | evasion fine if applicable | `registry-livestock-followups.ts:138-383`; `engine/livestock-movements.ts:253-389` | source-verified | Executed |
| Certificate read (gate) | — | `certificateForHerd` newest ≤ordinal, else native id for no-purchase herds | none | sale gate | movements+purchaseOnFile | `CERTIFICATE_REQUIRED` | none | `engine/livestock-movements.ts:423-462` | source-verified | Effective~ |

## Trace

- Quick-resale blocking verified: purchase → `arrivalStandstill.blocked` for elapsed <6d (latest purchase wins, whole-herd scope — sinks mixed-age herds bought into an existing herd: new arrivals block sale of old stock too; prompt's cohort-scope question, Medium friction, BF-F in findings).
- Certificate identity: caller `certificateId` ignored/echoed (`followups:151-154`); ids minted `MOV-<year>-<day>-<herd>-<n>` with high-water from existing rows (`movements.ts:106-121`) — collision-safe across ring eviction because sequence scans current rows; after cap-256 eviction the sequence could restart only if all rows with that prefix evicted (earliest-purchase retention keeps ≥1 row; prefix includes herd id + date, so same-day reissue after eviction of that day's rows is theoretically possible — Low).
- Ring eviction (BF-03 verified): `appendHerdMovement` keeps earliest purchase row and stamps `purchaseOnFile.certificateId` from it (`:161-192`), so certificate prerequisite survives eviction.
- Unreported evasion: only `unreported:true` **and** pathogen `high_path_ai` **and** avian species commits under standstill (`:273-320`); other standstills refuse. Followup then posts fine once (`postEvasionFine`, movementId-keyed `livestockEvasionFines`), records violation, may expose contacted on-premises avian herd with disease+notice (`followups:268-340`). **BF-02 residual:** `postEvasionFine` callers are only this followup and sale-gate success path (`livestock-sale-gate.ts:682-683`); no Night sweep — markers imported/migrated without a permit or sale call are never fined.
- Destination/contact: `toPremisesId` free string; contact exposure matched by `defaultPremisesId(candidate)===toPremisesId` — caller-invented destination strings simply match nothing (no premises registry validation) — Low.
- Withdrawal/standstill precedence in permit: standstill (disease quarantine OR arrival) checked before head/withdrawal validation for the refusal branch; evasion branch bypasses head>herd.head check (append may record head > herd.head — `appendHerdMovement` validates only safe-integer ≥0). Movement ≠ sale here (no head decrement on any movement path — certificate is paperwork, herd stays) — by design, note for profit stage.

## Gate assessment

Exposed ✓ (three aliases → one handler), Reachable ✓, Executed ✓, Effective ✓~, Observable ✓ (`evasionFineCents/Posted` echoed), Settled ✓~ (BF-B).

# Stage 6: Depopulation

Whether an authorized depopulation removes head and value, pays the calibrated indemnity once, rejects caller indemnity rates, and leaves a coherent notice/disposal obligation.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `manage_livestock action=depopulate|depopulation|depopulation_order` (`registry-livestock-followups.ts:1525-1527`). |
| Reachable | Verified | Requires an active notifiable order and a non-empty reason (`engine/livestock-reportable.ts:328-362`). |
| Executed | Verified (symbol) | `depopulateFollowup` (`registry-livestock-followups.ts:522-622`). |
| Effective | Partial | Indemnity is fixed at `DEPOPULATION_INDEMNITY_RATE` 0.5 and a caller `indemnityRate` is echoed as ignored (`:614-618`); but the allowed-set is `notifiable`, not strictly `reportable`, so ordinary mastitis/lameness unlock indemnity (BF-05). |
| Observable | Verified | `DEPOPULATION_ORDER` notice and returned `remainingHead`, `valueRemovedCents`, `indemnityCents`. |
| Settled | Verified | Cash debit / `gov_payments` credit for indemnity plus a livestock write-off entry (`:550-578`). |
| Repeatable | Verified | Partial depopulation leaves the herd and order, allowing later removals. |

## Trace

- Public tool/action: `manage_livestock action=depopulate`.
- Registration/availability: livestock domain.
- Handler: `depopulateFollowup`.
- Engine mutation: `removeHeadAndValue`, herd splice on full removal.
- Scheduler/Night caller: none.
- Persisted state/invariants: herd head/value; disease order retained on partial removal.
- Observation/alert: depopulation notice.
- Ledger/NAV: `cash` debit, `gov_payments` credit, livestock write-off.
- Source symbol: `src/farmbench/engine/livestock-reportable.ts#depopulationPlan`.
- Evidence class: source-verified.

## Verdict

Partially functional. Indemnity is caller-proof and posts once per removal, but the eligibility test admits non-reportable notifiable pathogens.

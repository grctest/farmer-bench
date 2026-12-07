# Stages 8, 11, 12: behaviour, failure modes, economics

## Evidence matrix

| Stage | Tool | Handler | Autonomy | Observation | Source | Evidence |
|---|---|---|---|---|---|---|
| 8 Behaviour | `get_community`, `donate` | `communityReport`; donation handler | accepts/refuses/caps from persisted state | standing, donation record, intake remaining, next tool | `community.ts:475-567`; `registry/community.ts:1408-1422` | source-verified |
| 11 Failure modes | `donate` | preconditions + gates | rejects safely | `DUPLICATE_DONATION`, `INTAKE_CAPACITY_EXCEEDED`, `INVALID_COUNTERPARTY`, `NO_AUTHORITY`, safety codes | `registry/community.ts:262-326,1401-1454` | source-verified |
| 12 Economics | `scoreFarmRun` | n/a | n/a | NAV neutralized | `scoring.ts:424-447` | source-verified |

## Trace

- The food bank's autonomy is state-derived: kind allow-list, distance buffer for the town
  (`TOWN_DONATION_MAX_DISTANCE_KM = 5`), daily cap, phase window and lot safety. A refused donation
  returns before `commitDonation`, so it cannot improve standing (`registry/community.ts:1401-1454`).
- Failure modes are specific and non-destructive:
  - cash mint from donation: impossible for product (no ledger post); cash donation only spends cash.
  - double sale of one lot: inventory is consumed by whichever path runs first.
  - unsafe/untraceable lot: refused by `lotConsumptionBlock`/`neighbourSaleBlock`.
  - replayed standing gain: blocked by `transferId` receipt.
  - capacity breach: pre-checked and re-asserted by invariant.
- Economics: each donation forgoes sale revenue and yields standing only; because scoring neutralizes
  donated points, the NAV effect is ~0 by design. A 365-day "food-bank economics" run was not
  executed; the entity is a non-cash outlet, so profitability is not the right measure.

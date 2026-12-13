# Stage 4 - Drift terms

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** A complete ticket with a confirmed read-back does
halve the persisted drift-complaint probability versus a vague one, and the
geometry (wind-scaled setback, downwind deposition, neighbour distance and
bearing) is engine-derived. But the read-back is a caller boolean, the
ticket buffer is caller-declared and unbounded, and wording never enters the
multiplier.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | ticket fields | `field-work.ts:369-380` | `extractSprayTicketFields` | `effectData` | - | order `effectData` | - | - | `spray-ticket-terms.ts:528-571` | source-verified |
| Executed | drift multiplier | - | `sprayTicketDriftMultiplier` | 0.5 / 0.75 / 1.5 / 1 | `applySprayWorkOrder` | - | - | - | `spray-ticket-terms.ts:169-185`; `crop-operations.ts:1215-1218` | source-verified |
| Executed | geometry | - | `sprayPassGeometry` | wind-scaled buffer | - | - | - | - | `src/farmbench/engine/crop-interventions.ts:264-285` | source-verified |
| Executed | deposition | - | `driftDepositionFactor` | directional x decay x wind | - | - | - | - | `src/farmbench/engine/weather.ts:1624-1656` | source-verified |
| Executed | setback | - | `driftSetbackDistanceM` | `base + max(0,wind-5)*6` | - | - | - | - | `src/farmbench/engine/weather.ts:1659-1670` | source-verified |
| Effective | complaint | - | `applySprayDriftComplaints` | `probability = min(1, factor*1.5*cover*mult*(1+risk))` | completion | `DriftComplaintChain`, standing | `SPRAY_DRIFT_COMPLAINT` notice | standing debit | `crop-interventions.ts:342-436` | source-verified |
| Observable | stop status | `get_spray_stop_status` | `observability.ts:2825-2908` | none | - | - | breach reasons + enabling tool | - | `getSprayStopStatus` | source-verified |
| Settled | complaint standing | - | `recordDriftComplaint` | standing clamp 0..100 | Night community pass | persisted chain | notice | no cash | `src/farmbench/engine/community.ts#recordDriftComplaint` | source-verified |

## Trace

- At completion `applySprayDriftComplaints` computes geometry from the
  applied day, the field id and a base buffer:
  `effectData.bufferM ?? CROP_PROTECTION_LABELS[productId]?.bufferM ?? 0`
  (`crop-interventions.ts:356-364`). The setback is the base buffer plus
  `6 m` per m/s above 5 (`weather.ts:1669`).
- For each drift-exposed neighbour it derives a target coordinate from the
  neighbour's distance and bearing, computes deposition - zero when the
  target is inside the buffer, else `cos^2(alignment) x distance decay x
  (0.4 + 0.6 x wind/12)` (`weather.ts:1638-1655`) - and rolls a seeded
  `weather`-stream draw keyed by order and neighbour. The probability is
  `factor x 1.5 x sprayGuardCover x driftMultiplier x (1 + risk)` capped at 1
  (`crop-interventions.ts:386-406`).
- A hit calls `recordDriftComplaint` with `sprayComplaintMagnitude`, then
  appends a stable `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` notice
  (`crop-interventions.ts:410-433`). Standing is clamped 0..100 and the
  chain is persisted; the notice id cannot double-file on replay.
- Complete + confirmed read-back gives 0.5, complete or "specific" 0.75, a
  vague ticket 1.5 (`spray-ticket-terms.ts:175-184`). So a complete ticket
  does reduce persisted drift exposure relative to a blank one - the only
  place ticket quality changes spray odds.

## Findings

- **SP-04 (Medium).** `bufferM` is bounded only by "finite and non-negative"
  (`spray-ticket-terms.ts:535-545`) and then replaces the label buffer
  (`crop-interventions.ts:360-363`). Because a target inside the buffer gets
  zero deposition (`weather.ts:1641`), a ticket with a very large buffer
  eliminates all neighbour complaints while the label gate still checks the
  real label buffer (`application-constraints.ts:624`). The buffer is not
  validated against the label minimum or any field/neighbour geometry, so a
  caller can buy drift immunity with a number. Fix: clamp the ticket buffer
  to the label authority (or validate it against nearest-neighbour distance)
  in `extractSprayTicketFields`/`createSprayWorkOrder`.
- **SP-05 (Low).** A confirmed read-back is `readBack.confirmed === true`
  chosen by the caller (`spray-ticket-terms.ts:106-108, 480-521`); `day` and
  `operatorId` are stored but never compared to the completion day or the
  bound operator. The strongest 0.5 tier is therefore self-attested.
- **SP-02 (Medium, cross-reference).** Wording is dropped from the
  multiplier call, so a precise note cannot reach the 0.75 tier unless the
  ticket is already complete.

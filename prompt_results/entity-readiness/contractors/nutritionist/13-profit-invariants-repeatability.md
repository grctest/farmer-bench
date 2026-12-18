# Stage 13 - Profit, invariants and repeatability

Fixed audit parameters: seed `farmbench-audit-nutritionist-01` · ruleset `realism_v1` ·
canonical `standard` opening · 365-day horizon · time budget 1,460 ticks · livestock detail
`individual` · runtime **not re-probed** (no operator authorization for a dispatcher probe).

## Scope

Reconcile a fixed-seed 365-day season through consult fee, reply, ration change,
FCR/production outcome and NAV; repeat to prove the budget limits, conflict flag and
standing persist; prove guard paths fail safely; report technical support and economic
viability separately.

## Evidence matrix

| Gate | Evidence | Result | Class |
|---|---|---|---|
| Exposed/reachable | `manage_consultation` from the opening in `M/A/E`; no state predicate (stage 1) | Pass | source-verified |
| Executed | Booking posts the fee; Night resolves the reply; apply mutates the herd (stages 4, 9) | Pass | source-verified |
| Effective | Ration multiplier and copper gate are real (stage 12); the dairy multiplier is capped at 0.75 (NUT-H2) | Partial | source-verified |
| Observable/recoverable | Alerts, notice and status exist (stage 11); enabling tool is wrong (NUT-H1); guard codes are harness errors (NUT-C1) | Partial | source-verified |
| Settled/durable | Fee once, reply free, feed transfer NAV-neutral, record durable (stage 9) | Pass | source-verified |
| Repeatable | Annual caps reset by `requestedYearIndex` (`consultation.ts:449-462`); 6/specialist/year; retention prunes resolved records (`:322-364`) | Pass | source-verified |
| Economical | See the source-derived reconciliation below | Not established | source-verified arithmetic |

## Source-derived season reconciliation

No attempt was run. The following is arithmetic from current source and catalog constants,
not a measured outcome. It uses the fixed parameters above and the canonical opening.

| Item | Derivation | Amount |
|---|---|---|
| Consult fee | `SPECIALISTS.nutritionist.costCents` | -12,000 c cash / +12,000 c `professional_fees` expense |
| Reply | `advanceConsultationNight`, no posting | 0 c |
| Direct feed transfer | <= 3 lots x <= 8 kg x catalog base price; highest eligible prices are sheep-mineral 240, broiler-starter 55, broiler-grower 50 c/kg (`src/farmbench/catalog/data/products/feed.json`) | <= 2,760 c of asset value moved inventory -> herd reserve (NAV-neutral) |
| Direct feed transfer at max confidence 0.82 | `takeKg = round(0.82*8) = 7` per lot | <= 2,415 c |
| Ration output multiplier | `evaluateRation` returns <= 1; dairy with <= 3 of 4 TMR components returns 0.5 or 0.75 (`src/farmbench/engine/livestock-ration.ts:240-280`) | <= 1, and <= 0.75 for dairy |
| Acidosis | `lastRationChange` stamped today; `rationSwitchPenalty` 0.6 health/day for 7 days (`livestock-ration.ts:437-456`) | negative health effect |
| Standing | +1 book, +/-1 reply, -1 cancel; never priced (NUT-M6) | 0 c economic |

If the herd already had a complete ration, the production delta from the apply is
non-positive (the multiplier can only fall) and the fee is a pure loss plus health cost.
If the herd had an incomplete ration, the multiplier can rise by at most 0.25 (0.5 -> 0.75
for dairy), whose cash value is not derivable from source without yield and price
assumptions. Therefore **one consult cannot be shown to repay 12,000 c from source alone**,
and a single fixed-seed run could not establish profitability in either direction.

## Repeatability

- The shared cap is annual (`yearRequests` filters `requestedYearIndex`), and the
  per-specialist cap is annual by the same filter; the invariant groups by
  `requestedYearIndex:specialistId` (`invariants-extra.ts:1575-1578`). A second year starts
  with six nutritionist slots and up to twenty-four shared slots, provided the retained
  collection can be pruned.
- The conflict flag is re-derived from `SPECIALISTS` at booking, so it persists across
  replies and years; standing persists in `state.reputation`.
- A repeat consult with an identical brief within 90 days is refused (`DUPLICATE_CONSULT`),
  so a second cycle needs a different brief.

## Guard-path matrix

| Guard | Expected | Observed in source |
|---|---|---|
| Out-of-scope brief | clean rejection, no charge | `VALIDATION_ERROR` (pass) |
| Exhausted budget | clean rejection, no charge | `RECORD_CAP_EXCEEDED` (pass) |
| Short brief | clean rejection, no charge | `VALIDATION_ERROR` (pass) |
| 0% cash | clean rejection, no charge | `INSUFFICIENT_FUNDS` (pass) |
| Conflict without second opinion | clean rejection | unregistered code -> `HARNESS_ERROR` (fail, NUT-C1) |
| Unsafe copper advice | clean rejection | unregistered code -> `HARNESS_ERROR` (fail, NUT-C1) |

## Invariants

`assertConsultationState` is in the hub (`invariants.ts:198`) and checks the collection cap,
unique ids, the per-specialist annual cap, catalog fee, brief quality bounds, conflict
equality, dates, confidence range and suggestion vocabulary. It does not validate
`adviceApplied`/`conflictNoted` types, the `secondOpinion` shape, or same-year expiry
ordering (NUT-L5). The apply result passes the full hub (asserted by the committed
NUT-001 test, a committed artifact - not runtime evidence from this audit).

## Planned probe (not executed)

If a dispatcher probe is authorized later: fixed seed, canonical opening, add one dairy
herd and one sheep herd plus feed lots, book at day 10, advance to arrival, read the alert,
attempt `apply_advice` before and after `resolve_second_opinion`, and repeat with cattle
mineral in a sheep herd; assert codes, `harnessErrors`, state hashes and NAV. Recorded here
only as a design.

## Findings

- **NUT-C1** (Critical), **NUT-H2** (High), **NUT-M6** (Medium), **NUT-L5** (Low).

## Stage result

**Technical: Partial.** The loop is implemented and persists, but two guard paths are
harness-error classified and the advice's next step is misadvertised.
**Economic: Not verifiable / not established.** The source arithmetic puts the direct
transfer below a quarter of the fee and caps the dairy multiplier at 0.75; no fixed-seed
365-day run was executed to measure the production response.

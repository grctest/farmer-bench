# Stage 13 — Profit, invariants and repeatability

**Stage verdict:** Not probed for economics; technical support Partially
functional (source-verified; no fixed-seed 365-day run executed).

## Source-derived season reconciliation

| Item | Value | Authority | Evidence |
|---|---|---|---|
| Agronomist fee per consult | 15,000¢ | `SPECIALISTS.agronomist.costCents` | source-verified |
| Per-year agronomist cap | 6 | `MAX_CONSULTS_PER_SPECIALIST` | source-verified |
| Max agronomist spend / year | 90,000¢ | 6 × 15,000 | source-verified (arithmetic) |
| Shared annual cap | 24 | `MAX_CONSULTATIONS` | source-verified |
| Starting farm | 40 acres (`home_place_40`) | `catalog/data/parcels.json` | source-verified |
| Fee per starting acre | 375¢/acre | 15,000 / 40 | source-verified (arithmetic) |
| Scouting visit on 40 ac | 2,500¢ | 1,500 + 25 × 40 | source-verified (arithmetic) |
| Advice lifetime | 90 days from arrival | `STALE_ADVICE_DAYS` | source-verified |
| Reply lag | 3 days | `SPECIALISTS.agronomist.lagDays` | source-verified |

The fee is a real cash expense: `professional_fees` debit / `cash` credit
lowers `computeNav`'s cash asset by 15,000¢. Advice itself changes no crop state,
so the only way the fee can pay for itself is through the decision it changes
(`scout_field`, `spray_field`, `record_crop_plan`) or by avoiding a wrong one.
No source-derived calculation can establish a positive expected return; that
requires a fixed-seed 365-day run. Neither the 15,000¢ fee nor a generic
reference profitability proves this specialist profitable.

## Guard paths (source-verified failure modes)

| Guard | Input | Outcome | Exact source |
|---|---|---|---|
| Out-of-scope topic | `specialistId:'agronomist', topic:'finance'` | `VALIDATION_ERROR` `{field:'topic', reason:'topic outside specialist scope'}`, no charge | `consultation.ts#requestConsultation` |
| Unknown topic | `topic:'pest'` | `VALIDATION_ERROR`, no charge | `consultation.ts#requestConsultation` |
| Short brief | 12-char trimmed limit; e.g. `'spray'` | `VALIDATION_ERROR`, no charge | `consultation.ts#MIN_BRIEF_CHARS` |
| Oversized brief | > 4,000 chars | `VALIDATION_ERROR` with `length`/`maxLength`, no charge | `consultation.ts#MAX_BRIEF_CHARS` |
| Exhausted per-specialist budget | 7th current-year agronomist request | `RECORD_CAP_EXCEEDED`, no charge | `consultation.ts#MAX_CONSULTS_PER_SPECIALIST` |
| Exhausted shared budget | 25th current-year request | `RECORD_CAP_EXCEEDED`, no charge | `consultation.ts#MAX_CONSULTATIONS` |
| Insufficient cash | cash < 15,000 | `INSUFFICIENT_FUNDS`, no record | `consultation.ts#requestConsultation` |
| Horizon overflow | booking day 363+ | `VALIDATION_ERROR` `{field:'arrivalYearIndex', reason:'reply would fall outside the 365-day run horizon'}` | `consultation.ts#requestConsultation` |
| Conflict without second opinion | confident `seek_second_opinion` + scouting present | `spray_field` → `BELOW_ACTION_THRESHOLD` with `manage_consultation action=resolve_second_opinion` | `field-work-resistance.ts#sprayThresholdBlock` |
| PHI block | spraying with active PHI | `ZONE_PHI_BLOCKED` / label gate | `crop-zones.ts`, `field-work.ts#spray_field` |
| Cancellation after reply | `cancel` on a resolved consult | `PRECONDITION_FAILED`, fee not refunded | `consultation.ts#cancelConsultation` |
| Cancellation before reply | `cancel` while pending | refund equals fee, record removed | `consultation.ts#cancelConsultation` |
| Zero cash | farm with 0¢ cash | `INSUFFICIENT_FUNDS`, no ledger post | `consultation.ts#requestConsultation` |

## Invariants

`assertStateInvariants` includes the consultation domain check
(`engine/state/invariants.ts` line 203), which validates, for every request:
record count ≤ 24, unique ids, per-`(year, specialist)` count ≤ 6, fee equals
the catalog fee for non-standing-priced specialists (`agronomist` = 15,000),
`briefQuality` in [0.5, 1], `conflictOfInterest` equals
`SPECIALISTS[id].conflict`, topic in `CONSULT_TOPICS`, specialist valid, dates in
range and ordered, `confidence` in [0,1], suggestion in `CONSULT_SUGGESTIONS`,
deliverable shape, contract verdict shape, expiry ordering, boolean
`adviceApplied`/`conflictNoted`, and `isValidSecondOpinion`. `runTick` runs
`assertStateInvariants` after each tick (summary invariants always; full hub at
Night close).

## Repeatability (source argument)

- **Annual reset.** Budgets are keyed on `requestedYearIndex`; a second year
  starts with 0 used for both caps while old records stay retained (up to 24).
- **Retention.** `pruneResolvedForRetention` only retires resolved requests and
  preserves unresolved ones, so a pending consult cannot be silently dropped by
  retention pressure.
- **Determinism.** Reply confidence/suggestion and the second-opinion draw are
  seeded (`consult.reliability`, record id, day), and step order in
  `advanceConsultationNight` is deterministic.
- **Conflict/standing durability.** `conflictOfInterest`, `conflictNoted`,
  `secondOpinion` and reputation scores are persisted on the record and
  `state.reputation`, surviving subsequent ticks and year rollover.
- **What remains unproven.** No fixed-seed 365-day run was executed to show:
  (a) the season can be played to a terminal state with consults; (b) the 3-day
  lag is observed through the public dispatcher; (c) the same seed repeats; or
  (d) any economic benefit. Those remain **not probed**.

## Defects touching this stage

- AGRO-01, AGRO-02 (Medium) and AGRO-03..07 (Low) — see
  [findings-and-fixes.md](findings-and-fixes.md). None is an invariant
  violation or crash in source; all are recovery-path, readout or scope issues.

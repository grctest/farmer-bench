# 4 — Embryo transfer (prompt 70)

**Verdict: Partially functional** (source-verified; runtime not re-probed).

Trace: `transfer_embryo` order 94.91 (`tools/registry/advanced-reproduction.ts:46`)
→ handler reads `donorHerdId|donor_id|donorId`, `recipientHerdId|recipient_id|recipientId`
→ `engine/advanced-reproduction.ts#transferEmbryo` (l.334).
Dispatcher normalization (`normalizeToolArgKeys`,
`tools/registry-types.ts:358`) mirrors `donor_id→donorId` and
`donorId→donorHerdId` in one pass over the **original** record, so a
`donor_id`-only call does not gain `donorHerdId`; the handler's `stringArgAny`
saves the dispatcher path, but the provider schema (fallback keys,
`REPRODUCTION_ID_ARG_KEYS` l.253) lists only `recipient_id` among aliases —
`donorId/recipientId/donor_id` are not provider-advertised (AR-01 residual).

Engine gates: distinct ids (`VALIDATION_ERROR`); both herds exist
(`UNKNOWN_HERD`); `breedable(donor) === breedable(recipient)` non-null
(`WRONG_SPECIES`); recipient open if breeding set (`BREEDING_NOT_READY`);
cash ≥ 250000¢ (`INSUFFICIENT_FUNDS`, `EMBRYO_TRANSFER_COST_CENTS` l.73).
Success: seeded uniform < 0.5 (`EMBRYO_TRANSFER_SUCCESS` l.76) on
`breeding.conception` keyed `donor:recipient`.

Gaps:
- **Donor never eligibility-checked (AR-03):** no age/condition/open/bred
  check on the donor (contrast recipient l.355-360 and sync booking
  `isBreedingReady`); the same herd can donate unlimited times, and the
  transfer record + `embryoDonorGenetics` stamp land only on the recipient
  (l.398-418). Donor-side status therefore shows nothing.
- **Cost on failure:** `pay` posts 250000¢ before the record is built, on both
  outcomes — correct per "paid attempt", but the result data does not say so.
- **Forecast clamp (AR-02 residual):** success writes a `forecastOnly`
  parturition row with `dueDay = Math.min(365, day + gestationDays)` (l.426) —
  a December transfer forecasts a day-365 due date; the breeding `daysBred`
  path is authoritative, but the row misleads any scheduled-items reader.
- Record id `ET-{year}-{day}-{recipient}-{globalTransfers+1}` is unique while
  transfers are retained (prompt-resolved); invariants do not enforce it
  (AR-07).

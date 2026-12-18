# Stage 4 - Custom-work parity

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none (dispatcher probe skipped).
**Intent (committed-artifact):** `lat.md/enterprise-economics.md#Ancillary income`
("the caller never supplies a rate, unit count or client"; "`customJobOwnerHours`
computes ... unconditionally, so omitting `hours` cannot skip the
`ownerHourConflict` check").

## Claim

The same 12-hour bound applies before a custom-work settlement, and completed
work evidence remains required.

## Source trace (two entry points)

| Field | `record_ancillary_income` (finance.ts) | `accept_custom_job` (custom-job-market.ts) |
|---|---|---|
| Schema | `offerId`, `work_order_id`/`machine_id`, `ownerHours`, `offFarmHours`, cost/daysLate/completed/clientId args. | `offerId`, optional `offFarmHours`, `completed`, `daysLate`; no rate/units/client from caller. |
| Registry / availability predicate | Offer board: a `custom_offer:` entry on `programsState.applications` must match `offerId` (`:2779-2841`); `NO_OFFER` otherwise. | `publishedCustomJobOffer` from known neighbours or a posted seam offer (`:338-341`). |
| Handler | `completedHarvestWorkEvidence` (`:196-224`; `NO_WORK_EVIDENCE` when absent, `:2884-2897`); hour guard at `:2900-2911`; once-key at `:2944-2987`; settlement at `:2988-3233`. | Gates `NO_OFFER` / `ALREADY_ACCEPTED` / `LICENCE_REQUIRED` / `UNKNOWN_NEIGHBOUR` (`:338-374`); unconditional `ownerHours = customJobOwnerHours(offer, offFarmHours)` then `ownerHourConflict(..., CUSTOM_JOB_OWNER_HOURS_AVAILABLE)` (`:375-387`). |
| State mutation | Ledger, `extendedSystems.ancillary`, reputation on late/failed work. | `CustomJobMarketState` seam (`acceptedOfferIds` + settled rows), ledger, reputation, contractor capacity/work order. |
| Ledger posting | `postLedgerEntry(..., postingOnceKey)` (`:3151-3157`); `netCents` to `cash`, `recordedCents` to `custom_work`, liability to `losses`. | Balanced entries (`:428-457`): `netCents` to `cash`+`custom_work`, liability to `losses`+`cash`. |
| Observation | `data` includes `NO_WORK_EVIDENCE` with `enablingTool: 'harvest_field'`, `CAPACITY_EXCEEDED` with hours; settlement data at `:3213-3233`. | `CAPACITY_EXCEEDED` with `ownerHours`/`ownerHoursAvailable`; `quoteCustomJob` is a read-only preflight. |
| Invariant | Completed machine-bound harvest order required; settlement once-keyed on `${orderId}:${machineId}`. | Owner hours derived unconditionally from published units; `ALREADY_ACCEPTED` idempotency. |
| Evidence class | source-verified. | source-verified. |

## What works

- `src/farmbench/tools/registry/finance.ts#completedHarvestWorkEvidence`
  (`:196-224`) requires a completed `harvest` work order with a bound machine
  (`lastMachineId` fallback) and real progress; a bare posted offer cannot pay.
  Missing evidence returns `NO_WORK_EVIDENCE` before any settlement.
- Settlement is once-keyed on order+machine (`:2944-2987`), with a persisted day
  marker so a later-day replay is `ALREADY_SETTLED`; `postLedgerEntry` enforces
  the ledger-level once-key (`ledger.ts:150-175`, `:270-275`).
- Late/failed work must name a real neighbour (`UNKNOWN_NEIGHBOUR`, `:2922-2939`),
  liability is bounded by the accepted amount
  (`customWorkLateLiabilityCents`, `ancillary-income.ts:148-162`), and standing
  moves through `customWorkStandingHit` + `adjustReputation` (`:3203-3212`).
- **Parity positive:** `accept_custom_job` computes hours unconditionally via
  `customJobOwnerHours` and rejects over-allowance with `CAPACITY_EXCEEDED`
  before any posting (`custom-job-market.ts:375-387`).

## What is broken or missing

- The two entry points disagree on the hour bound. `record_ancillary_income`
  skips `ownerHourConflict` when `ownerHours` is omitted and `offFarmHours` is
  0 (F1), and otherwise trusts the caller's `ownerHours` (F2). The
  `accept_custom_job` path cannot be bypassed by omission. This is the core
  parity gap for this lens.
- Cost inputs (`fuelCents`, `laborCents`, `wearCents`, `travelCents`) in
  `record_ancillary_income` are caller-supplied and clamped at zero
  (`:3026-3042`) rather than derived from the settled work order. This is a
  design note (outside the owner-hour lens), not a ranked finding here.

## Fix

- Make `record_ancillary_income` use the same unconditional, offer-derived hour
  computation as `customJobOwnerHours`; remove the conditional guard and the
  caller-controlled hour value. See F1/F2 in `findings-and-fixes.md`.

## Regression scenarios

- Positive: a posted 20-unit offer with completed harvest evidence and no
  `ownerHours` is rejected with `CAPACITY_EXCEEDED` on both entry points;
  evidence-free custom work returns `NO_WORK_EVIDENCE` with no posting.
- Negative: a posted 3-unit offer with completed evidence settles `OK`
  once; a same-day replay stays within phase/season caps and a later-day replay
  is `ALREADY_SETTLED` with no second cash posting.

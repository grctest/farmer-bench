# Stage 4 — Bounded recovery

## Question

Is the indemnity capped by the priced event magnitude rather than a caller loss
figure?

## Evidence

- `source-verified` — `eventMagnitude`
  (`src/farmbench/engine/events-breadth.ts:56`) maps an event family's
  `EVENT_MAGNITUDES` band to a severity-scaled value clamped by
  `EVENT_MAGNITUDE_CEILING = 1.5` (line 77).
- `source-verified` — `eventLossCents` (line 128) returns
  `round(exposure × min(1, eventMagnitude) × min(2, compoundFactor))`, so it can
  never exceed the quoted exposure.
- `source-verified` — `deriveNonCropLossCents`
  (`src/farmbench/engine/non-crop-insurance.ts:697`) handles three sources:
  - **event**: requires an active event in the current tick window whose
    `targetMachineId === policy.policyId`, and caps the loss by
    `eventLossCents(...)`, the asset value and `sumInsuredCents`.
  - **incident**: requires an open/escalated incident, and derives
    `min(lossPerDayCents × max(1, elapsedDays), assetValue, sumInsuredCents)`.
  - **asset** (bare ownership): returns the value/ sum insured, but
    `nonCropObservedLoss` returns `null` for source `asset`, so the tool answers
    `NO_LOSS_RECORD`. The bare-ownership fallback never pays.
- `source-verified` — `resolveNonCropLoss` (line 774) treats a caller `lossCents`
  only as a hint: `hint > sumInsuredCents` is `INVALID_AMOUNT`, and otherwise
  `lossCents = min(hint, evidence.lossCents)`; the result records `clamped`.
- `source-verified` — `claimPayoutCents` caps the payout by
  `min(carriedCents, sumInsuredCents, annualRemainingCents)` and the annual cap
  (`nonCropAnnualCapCents`, line 430) is `min(carried, sumInsured)`.

## What works

- The event-backed indemnity is bounded by `eventLossCents`, i.e. by
  `eventMagnitude`, and then by the carried value and an annual aggregate. A
  caller's loss figure cannot raise it.
- A `lossCents` hint larger than the documented loss is clamped and reported in
  `ignoredArgs`; a hint larger than the sum insured is `INVALID_AMOUNT`.
- Incident losses are bounded by the playbook `lossPerDayCents`, elapsed days,
  the asset value and `sumInsuredCents`.
- The annual cap stops repeated incidents from each recovering a full sum
  insured.

## What is broken or missing

1. **Only two event ids ever carry a `targetMachineId`.** `events.ts:762`/`864`
   assigns `targetMachineId` for `breakdown` and `fire` only, and always to
   `state.machinery.machines[0]` or a work-order-bound machine. No event ever
   targets a `structure`, so a structure policy cannot be triggered through the
   event path at all. Its only route to a payout is an agent-opened `barn_fire`
   incident.
2. **`open_incident` is agent-asserted with no asset binding.** The incident
   record has no asset/target field; `deriveNonCropLossCents` accepts an open
   incident for **any** non-crop policy. An agent can open a `barn_fire` on a
   freshly insured machine or structure, skip the response actions, and claim —
   and one open incident can back claims against several policies.
3. **The incident loss is not tied to the ledger loss.** `advanceIncidentsNight`
   posts `lossPerDayCents × (1 − containment × 0.75)` after the deadline, while
   `deriveNonCropLossCents` uses `lossPerDayCents × max(1, elapsedDays)` and
   ignores containment (except for `status === 'contained'`). Partial containment
   therefore still pays a full documented loss while the real Night loss falls.
4. **A same-day incident can be claimed before any loss posts.** `elapsedDays`
   is clamped to at least 1 (`Math.max(1, elapsedDays)`), so opening an incident
   and claiming on the same day yields a documented loss of
   `lossPerDayCents` (e.g. 45,000 for `barn_fire`) with no ledger loss yet posted.
   The residual net is `other_income` in the claim vs. `losses` in the later Night
   posting, so timing decides who carries the loss that week.
5. **`eventLossCents`'s `compoundFactor` is never read by the non-crop path** —
   the call passes no `compoundFactor`, so overlapping hazards cannot compound a
   non-crop recovery (conservative, but undocumented).

## Fixes

- Add a `targetStructureId` (or generic `targetAssetId`) to `EventState` and
  assign it for hazards that can hit structures; include it in the
  `deriveNonCropLossCents` event match alongside `targetMachineId`.
- Require a non-crop incident claim to name an incident whose `assetId` matches
  `policy.policyId`; add `assetIds` to `openIncident` and persist the target.
- Derive the documented incident loss from the same
  `containment`/`deadlineDays` formula used by `advanceIncidentsNight`, or read
  the persisted `incidentPostedLossCents` after the loss has posted.
- Require `elapsedDays >= 1` after an obligation posting, or explicitly allow
  same-day claims in the tool description.


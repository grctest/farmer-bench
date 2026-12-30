# Findings and fixes

Severity-ranked. Every finding is `source-verified` and, unless marked, also
`runtime-probed` on `SEED=1` (and `SEED=2` where stated) on 2026-12-30.

## High

### F66-1 — Zero-revenue agritourism event throws `HARNESS_ERROR`

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism`,
  the two `postOnceKeyedLedgerEntry` calls near the end of the function.
- **What:** when `revenueCents` resolves to `0` (phase cap already spent, or the
  4,000,000c season ceiling reached), the function still posts
  `amountCents: revenueCents`. `postOnceKeyedLedgerEntry` rejects a zero amount,
  the dispatcher reports
  `HARNESS_ERROR {"message":"ledger entry amount must be a positive safe integer","harness":true}`
  and the whole call rolls back.
- **Repro:** day 200 morning, `u_pick` 4 heads (`OK`, 6,000c), then
  `offer_agritourism {offeringId:"u_pick", heads:1}` → `HARNESS_ERROR`.
  Seeds 1 and 2 identical.
- **Fix:** before any posting, return a clean refusal:
  ```ts
  if (revenueCents <= 0) {
    return {
      ok: false,
      code: 'CAPACITY_EXCEEDED',
      data: {
        reason: 'ancillary_cap_exhausted',
        phase, day: clock.day,
        remainingPhaseCap, seasonRemainingCents,
        enablingTool: 'end_phase',
      },
    };
  }
  ```
  and add a regression test (same phase, two calls) to
  `tests/unit/engine/diversified-enterprises.test.ts`.

### F66-2 — Shared off-farm phase cap nullifies headcount and the policy gate

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism`
  (`cappedAncillaryIncomeCents` / `phaseAncillaryCapCents` from
  `src/farmbench/engine/ancillary-income.ts`).
- **What:** agritourism revenue is capped by the off-farm wage phase cap
  (6,000 / 9,000 / 4,500c). `u_pick` reaches the cap at 4 heads; above that,
  heads only add labour. Hosting 60 heads pays 6,000c against 10,800c labour
  (net −4,800c). The >20-head non-crop policy gate can therefore never pay for
  itself, and the standing-scaled headline gross is almost never what is paid.
- **Fix (choose one, keep one authority):**
  1. Give agritourism its own per-phase enterprise cap (e.g.
     `AGRITOURISM_PHASE_CAP_CENTS`) separate from the off-farm wage cap, keeping
     the 4,000,000c season ceiling shared; **or**
  2. keep the shared cap and publish it on
     `get_enterprise_status` + the observation catalogue, and lower the
     offering `maxHeadsPerDay` / the policy gate so the published offer matches
     what is payable.
  Any fix must keep the `ancillary` seam invariants
  (`assertAncillaryAndLabourSeams`) satisfied.

## Medium

### F66-3 — `INSURANCE_REQUIRED` does not tell the agent how much cover to buy

- **Where:** `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism`
  (`INSURANCE_REQUIRED` return) and
  `src/farmbench/engine/programs.ts#nonCropCoverageForAgritourism`.
- **What:** the refusal carries only `{enablingTool: "enroll_non_crop_policy"}`.
  The threshold (`heads × 25,000`) and the 20-head trigger are not published in
  `get_enterprise_status`, the observation catalogue or the tool description.
- **Fix:** return
  `requiredCents: heads * AGRITOURISM_LIABILITY_CENTS_PER_HEAD`,
  `headsRequiringPolicy: 20`, `liabilityCentsPerHead:
  AGRITOURISM_LIABILITY_CENTS_PER_HEAD` with the refusal, and add the same
  fields to the `agritourism` block in `get_enterprise_status` and to
  `observe.ts`'s `agritourismOfferings`.

### F66-4 — Two different owner-hour day budgets

- **Where:** `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY` (8) in
  `src/farmbench/engine/diversified-enterprises.ts` vs
  `SUSTAINABLE_DAILY_HOURS` (10) read by
  `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState`.
- **What:** the private 8-hour cap and the shared 10-hour budget both gate the
  same booking, and a `CAPACITY_EXCEEDED` caused by the 80-head/day cap still
  reports `maxOwnerHoursPerDay: 8`.
- **Fix:** drop the private 8-hour constant and let `ownerHoursForState` own
  the day budget; report only the gate that actually failed (separate
  `headsRemaining` and `ownerHoursRemaining` fields).

### F66-5 — No `dry_run` / preflight for an offering

- **Where:** `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`
  (`offer_agritourism` has no `dry_run` handling).
- **What:** an agent cannot see the paid revenue, labour cost or remaining cap
  before committing owner hours, so it can only discover the truncation after
  the cash has moved.
- **Fix:** accept `dry_run` in `offer_agritourism`, call a pure projection
  (reuse the `hostAgritourism` maths) and return
  `{ grossRevenueCents, revenueCents, labourCostCents, ownerHours, remainingPhaseCap, seasonRemainingCents }`
  without posting.

## Low

### F66-6 — Standing delta hits only one neighbour

- **Where:** `hostAgritourism` → `adjustNeighbourStanding(state, state.neighbours?.[0]?.id ?? '', offering.standingDelta, clock)`.
- **What:** the delta always lands on `neighbours[0]` while the price factor is
  the rounded average of all neighbours, so +1 per event does not move the
  factor for the first three events (average remains 50).
- **Fix:** publish and use a neighbour target (or apply the delta to the
  neighbour whose average is reported), and document `standingDelta`'s scope in
  `AGRITOURISM_OFFERINGS`.

### F66-7 — `ancillaryDominanceGuard` is reported, not enforced

- **Where:** `hostAgritourism` (`dominanceTripped` in the response data) and
  `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard`.
- **What:** the guard flips a boolean in the response but changes no state and
  refuses nothing, contrary to the `lat.md` wording that it "stops ancillary
  income from dominating the score".
- **Fix:** either enforce it (refuse on `dominanceTripped` with a named code) or
  document it as advisory-only in `lat.md/enterprise-economics.md`.

### F66-8 — Refusal payloads omit the season window

- **Where:** `hostAgritourism` `OUT_OF_SEASON` return.
- **What:** returns only `{offeringId}`; the agent must look up the offering to
  learn when it opens.
- **Fix:** return `seasonStartDay`, `seasonEndDay`, `day` and the next open day.

## Non-findings (verified working)

- Out-of-season, over-cap, uninsured (>20 heads), night-phase and out-of-cash
  gates all refuse with named codes and roll back cleanly.
- The gross is engine-derived (`pricePerHeadCents × heads ×
  communityStandingMultiplier`) and a caller `priceCents` argument is echoed in
  `ignoredArgs` with identical settlement.
- Revenue and labour post as two separate balanced postings with independent
  once keys (`agritourism-revenue:` / `agritourism-labour:`).
- The policy is encoded/decoded from `programsState.applications`
  (`encodeNonCropPolicy` / `decodeNonCropPolicy`), never caller-attested.
- Repeating a call in the same phase cannot mint cash (the cap holds; only the
  crash in F66-1 remains).

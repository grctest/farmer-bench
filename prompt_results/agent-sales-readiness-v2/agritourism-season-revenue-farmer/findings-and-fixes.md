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

## Implementation status (2026-12-31)

Every audited finding below is implemented and verified in the current tree.
No finding is left partial or blocked.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F66-1 | High | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` (both ledger legs guarded by `revenueCents > 0` / `labourCostCents > 0`); no zero-amount posting is attempted | `tests/unit/engine/v6-diversified-ancillary-fixes.test.ts` (F18-09, two tests); `SEED=1` and `SEED=2` probes return `OK` with `revenueCents: 0` instead of `HARNESS_ERROR`. Deliberate behaviour: the repo's convention is a capped `OK` success (not a refusal), so the audited crash is gone and the existing F18-09 contract is preserved. |
| F66-2 | High | Implemented and verified (option 1) | `src/farmbench/engine/ancillary-income.ts#AGRITOURISM_PHASE_CAP_CENTS`, `#agritourismPhaseCapCents`, `#cappedAgritourismIncomeCents`, `#agritourismDominanceGuard`; `src/farmbench/engine/diversified-enterprises.ts#AgritourismPhaseRecord`, `DiversifiedEnterprisesState.agritourismPhase`, `#hostAgritourism`; `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState`; status/observation publication in `src/farmbench/tools/registry/diversification.ts` and `src/farmbench/engine/observe.ts` | `tests/unit/engine/agritourism-sales-fixes.test.ts` F66-2 tests (60-head `u_pick` pays 108,000c against 10,800c labour; phase cap 120,000c; shared 4,000,000c season ceiling still binds); `SEED=1` probe `HOST_60` now pays 108,000c instead of 6,000c. The shared off-farm cap `PHASE_CAP_CENTS` still owns wage/custom work (`tests/unit/engine/v6-diversified-ancillary-fixes.test.ts` F18-05 passes). |
| F66-3 | Medium | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` (INSURANCE_REQUIRED payload); `src/farmbench/tools/registry/diversification.ts` agritourism status block + `offer_agritourism` description; `src/farmbench/engine/observe.ts` `catalogues.agritourismOfferings` | `tests/unit/engine/agritourism-sales-fixes.test.ts` F66-3 tests (refusal carries `requiredCents: 525000`, `headsRequiringPolicy: 20`, `liabilityCentsPerHead: 25000`; status and observation publish the same fields and `inSeasonToday`); probe `21_HEADS_NO_POLICY` confirms the payload. |
| F66-4 | Medium | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts`: removed private `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY`; split `CAPACITY_EXCEEDED` into `daily_head_cap` (`headsRemaining`) and `owner_hour_conflict` (`ownerHoursRemaining`), sharing `ownerHoursForState`'s 10-hour budget | `tests/unit/engine/agritourism-sales-fixes.test.ts` F66-4 tests; stale `tests/unit/engine/p1-enterprise-arbitration.test.ts` budget expectation updated from 2 to 3 events (10h shared budget) and asserts `reason: 'owner_hour_conflict'`. |
| F66-5 | Medium | Implemented and verified | `src/farmbench/tools/registry/diversification.ts#offer_agritourism` (hand-written schema, `neighbourId`/`dry_run`); response now publishes `labourCostCents`, `phaseCapCents`, `remainingPhaseCapCents`, `seasonCapCents`, `remainingOwnerHours`; marketing-domain dry-run wrapper previews without mutating state | `tests/unit/engine/agritourism-sales-fixes.test.ts` F66-5 test (dry_run returns projection and cash unchanged). |
| F66-6 | Low | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` accepts `neighbourId`, returns `standingTargetId`/`standingDeltaApplied`/`standingDeltaScope`; `AGRITOURISM_STANDING_DELTA_SCOPE`; registered `neighbourId` in `src/farmbench/tools/input-schema-fallbacks.ts#AUDITED_TOOL_ARG_KEYS`; scope published in `get_enterprise_status` | `tests/unit/engine/agritourism-sales-fixes.test.ts` F66-6 tests (named neighbour moves +1, default first neighbour unchanged, unknown id refused with `UNKNOWN_NEIGHBOUR`). |
| F66-7 | Low | Implemented and verified (documented advisory-only) | `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` returns `dominanceAdvisory: true`; `lat.md/enterprise-economics.md#Diversified enterprises` documents advisory-only agritourism dominance and the enforced `ANCILLARY_DOMINANCE` off-farm refusal | Response field asserted in `tests/unit/engine/agritourism-sales-fixes.test.ts`; lat.md paragraph updated. |
| F66-8 | Low | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` `OUT_OF_SEASON` payload includes `seasonStartDay`, `seasonEndDay`, `day`, `nextOpenDay`, `enablingTool` | `tests/unit/engine/agritourism-sales-fixes.test.ts` F66-8 test; `SEED=1` probe `OUT_OF_SEASON` output. |
| Stage-1 orientation gaps | High (orientation) | Implemented and verified | `get_enterprise_status` now returns an `agritourism` block: `headsRequiringPolicy`, `liabilityCentsPerHead`, `maxHeadsPerDay`, `ownerHoursBudget/Used`, `remainingPhaseCapCents`, `seasonCapCents`, `seasonRemainingCents`, `standingDeltaScope`, per-offering `inSeasonToday`; `observe.ts` catalogue enriches `agritourismOfferings` with `inSeasonToday`, `headsRequiringPolicy`, `liabilityCentsPerHead` | `tests/unit/engine/agritourism-sales-fixes.test.ts` F66-3 status/observation test. |

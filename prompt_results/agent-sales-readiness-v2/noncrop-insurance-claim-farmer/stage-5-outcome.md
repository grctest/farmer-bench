# Stage 5 — Outcome

## Question

Does a fixed-seed year show one real cash posting and no duplicate claim?

## Evidence

- `runtime-probed` (bounded, no 365-day loop) — seed `probe-noncrop-1`:
  - Enrolled `PROBE-BIN` at 500,000c on a 1,000,000c asset with `renewalDay: 365`.
  - Opened a `barn_fire` incident on day 1, claimed on day 11:
    `claim_non_crop_loss` → `OK`, `lossCents: 450000`, `payoutCents: 281250`,
    cash `10,000,000 → 10,281,250` (one posting), settled key stamped.
  - Immediate replay → `ALREADY_FILED`, cash unchanged.
  - Same incident claimed on day 41 (`lossDay` supplied as 41) → `CLAIM_DENIED`,
    `noticeMet: false`, cash unchanged, no settled key.
  - Event path with a `breakdown` event on day 1 (machine-targeted,
    severity medium) and a 400,000c hint → documented loss 500,000c,
    `payoutCents: 250000`, `annualRemainingCents: 250000`.
- `source-verified` — `claim_non_crop_loss`
  (`src/farmbench/tools/registry/insurance.ts:1696`) calls `postLedgerEntry` once
  with `cash` debit / `other_income` credit and stamps
  `nonCropClaimCountKey`, `nonCropSettledClaimKey` and `nonCropAnnualPaidKey` in
  `programsState.funds`.
- `source-verified` — the ledger is balanced (`postLedgerEntry` rejects
  unbalanced postings) and the claim dedupe is checked before any payout.
- `source-verified` — the settlement path is also covered by
  `tests/unit/engine/enh-noncrop-insurance.test.ts` for incident replay,
  late-notice denial and bare-ownership (`NO_LOSS_RECORD`) scenarios.

## What works

- One real, balanced cash posting per settled claim; no duplicate on replay.
- The 30-day deadline refuses late claims with no side effects.
- The annual aggregate cap moves with each payout (`annualRemainingCents`).
- `get_insurance_status` survives the claim and shows `claims` incremented.

## What is broken or missing

1. **`eventId` is matched against the catalog eventId, not the event id.**
   Passing the event's unique `id` (the value an agent reads from `get_events`)
   returns `NO_LOSS_RECORD`; only `eventId` (e.g. `breakdown`) matches. If two
   active events share the catalog id, `.find` takes the first.
   This was reproduced in the probe (`eventId: 'EV-P1'` → `NO_LOSS_RECORD`).
2. **A claim on a same-day agent-opened incident pays before any loss posts.**
   `deriveNonCropLossCents` uses `max(1, elapsedDays)`, so a claim can be paid
   on the day the incident is opened; the Night loss only posts after the
   incident's `deadlineDays`. Net cash can therefore rise first and the loss
   debit arrive later.
3. **No full 365-day Season probe was run** within the time budget. This only
   shows the fixed-seed hand-off and dedupe; the full-season premium cycle
   (`settleDueNonCropPremiums` on `renewalDay`, `invest`/lapse markers) is
   `source-verified` only.

## Fixes

- Match the event argument against `event.id` first and fall back to
  `event.eventId` (or rename the argument to `eventKind` and document it).
- Require the incident's `elapsedDays` to exceed its `deadlineDays` before
  computing a documented loss, or read the persisted `incidentPostedLossCents`.
- Add a fixed-seed Season test that enrolls a non-crop policy, lets a breakdown
  event fire, and asserts final `cash` and ledger count.


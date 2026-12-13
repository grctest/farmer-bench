# Stage 5 - Outcome

Does a fixed-seed year show one real cash posting and no duplicate claim?

- Probe command (intended): `bun run farmbench smoke --seed 1`, claim once, replay the
  same claim, then claim the same loss through its incident id and its event id; diff cash
  and `programsState.funds`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only). Ledger legs below are read from
  the posting code.

## Source symbols inspected

- `src/farmbench/tools/registry/insurance.ts:1551-1665` (settled key, posting, funds).
- `src/farmbench/engine/non-crop-insurance.ts#nonCropSettledClaimKey` :378-384,
  `#isNonCropClaimSettled` :392-401,
  `#settleDueNonCropPremiums` :767-812; Night caller
  `src/farmbench/engine/finance/lending-night.ts:117`.
- `src/farmbench/engine/emergency-response.ts:318` - `IncidentState.eventId`.

## Verdict: works with a duplicate-claim gap

Works:

- A successful claim posts one balanced entry (cash debit / `other_income` credit) and
  stamps `noncrop_settled_claim:<policy>:<reference>:<year>` in funds; a replay on the
  same reference returns `ALREADY_FILED` before any posting.
- The claim count is persisted and raises the next renewal premium (15% per claim, capped
  at 60%), and the premium Night pass has a live caller.
- `policyActive` at claim time uses the full year context, so a lapsed policy pays nothing
  until re-enrolled.

Gap (F68-02):

- The settled key is per reference. One underlying loss can be named twice - once by its
  incident id and once by the incident's linked event id (`IncidentState.eventId` exists,
  and `deriveNonCropLossCents` accepts either). Both produce different keys, so both pay
  in the same year against the same asset.

Fix: key the settled-claim marker on the asset + loss year (or record the incident/event
pair) so one loss pays once.

Findings: F68-02.

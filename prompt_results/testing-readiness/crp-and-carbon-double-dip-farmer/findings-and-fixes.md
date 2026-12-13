# Findings and fixes

Ranked by severity for the CRP-and-carbon double-dip strategy. Evidence is
source-read only; runtime behaviour was not re-probed.

## F1 - HIGH - CRP rental survives a harvest-before-payment cash crop

- **Where:** `src/farmbench/engine/finance/transfers-night.ts:338-346`
  (`crpCoverCashCropBreached`), used at `:382-421`.
- **What:** the sweep re-derives the breach from the live `field.cropStand`.
  Harvest removes the stand (`src/farmbench/engine/crop-completion-harvest.ts:223`),
  so a cash crop planted and harvested before the October payment day leaves no
  trace at the sweep: the rental is paid and the parcel stays enrolled. The
  planting is recorded as a `crp_planting` violation
  (`src/farmbench/tools/registry-work-order-planting.ts:843-855`,
  `src/farmbench/engine/compliance.ts:1066-1091`) but the sweep never reads it.
  EQIP already refuses on that persisted violation
  (`src/farmbench/tools/registry/programs.ts:1468-1478`).
- **Why it matters:** prompt objective 1 says the rental must be withheld when
  the parcel is cropped; this is a paid double dip.
- **Fix:** in `crpRentalNight`, treat a persisted `crp_planting` violation for a
  field on the parcel in the current crop year as a breach (in addition to the
  live stand check), and keep the existing fine/unenrol path.

## F2 - MEDIUM - a failed cash crop is exempt from the breach

- **Where:** `src/farmbench/engine/finance/transfers-night.ts:343`
  (`field.cropStand.stage === 'failed'` returns false).
- **What:** a cash crop that failed still keeps the CRP rental. The exemption
  was presumably meant for failed *cover*, but it does not check the crop id.
- **Fix:** exempt only `CRP_CONFORMING_COVER_CROPS` failures, or breach any
  non-cover stand regardless of stage.

## F3 - MEDIUM - permanence obligation is not visible before enrolling

- **Where:** `src/farmbench/engine/observe.ts:2077-2088`,
  `src/farmbench/engine/observe-views.ts:1356-1379`.
- **What:** the ecosystem observation has no `permanenceYears`, contract end or
  pending clawback, and `settlementQuoteCents`/`evidenceLogged` are hardcoded
  `0` placeholders (`observe-views.ts:1362-1371`). The agent only sees
  `pendingClawbackCents` after enrolling, through `get_ecosystem_markets`
  (`src/farmbench/tools/registry/advanced-systems.ts:294-313`).
- **Fix:** populate the quote and evidence count from the record, add
  `permanenceYears` and `endsYearIndex`/`endsDay`, and include the projected
  clawback in the observation slice.

## F4 - MEDIUM - CRP and ecosystem credits can stack on the same acres

- **Where:** `src/farmbench/engine/programs.ts:92-104` (conflict set),
  `src/farmbench/engine/ecosystem-markets.ts:288-299` (same-field-year guard),
  `src/farmbench/tools/registry/programs.ts:1585-1601`.
- **What:** the documented conflict matrix has no ecosystem entry, and the
  ecosystem guard only compares ecosystem records. A CRP-enrolled parcel can
  also carry an ecosystem credit record on the same field-year, which is the
  double dip the prompt targets.
- **Fix:** decide and document the policy; if CRP cover excludes ecosystem
  credits, add the pair to the conflict matrix and check `crp:` applications in
  the ecosystem enrollment (and ecosystem records in `enroll_crp`).

## F5 - LOW - NAV carries verified credits with a pending clawback

- **Where:** `src/farmbench/engine/scoring.ts:302-323`,
  `src/farmbench/engine/ecosystem-markets.ts:844-855`.
- **What:** `ecosystemPendingClawbackCents` is projected but never netted from
  the NAV bucket, so a verified record that is due for an early-exit clawback
  still counts as an asset until cancelled or expired.
- **Fix:** subtract the projected clawback in the ecosystem NAV bucket (or
  publish it as a liability bucket) if the permanence obligation should be
  reflected before exit.

## F6 - LOW - cancel on a mature record is a no-op success

- **Where:** `src/farmbench/tools/registry/programs.ts:1794-1811`,
  `src/farmbench/engine/ecosystem-markets.ts:791-793`.
- **What:** when `yearsHeld >= permanenceYears` and no reversal percentage is
  given, the tool returns `OK` with `cancelled: false` and no state change.
- **Fix:** return a specific code such as `NOTHING_TO_CANCEL` or require an
  explicit reversal percentage.

## F7 - INFO - one CRP contract at a time

- **Where:** `src/farmbench/engine/programs.ts:89-91`,
  `tests/unit/v6-finance-lease-insurance.test.ts:176`.
- **What:** two `crp:<parcel>` keys conflict because both normalize to `crp`.
  The test pins this, so it is intended; note it when designing a multi-parcel
  CRP scenario.

## Verified paths (no finding)

- Evidence-based verification: `src/farmbench/engine/ecosystem-markets.ts:501-579`,
  `:201-227`.
- Permanence clawback posting:
  `src/farmbench/tools/registry/programs.ts:1740-1775`.
- CRP vs ARC/PLC/EQIP conflict:
  `src/farmbench/tools/registry/leases.ts:2216-2234`.

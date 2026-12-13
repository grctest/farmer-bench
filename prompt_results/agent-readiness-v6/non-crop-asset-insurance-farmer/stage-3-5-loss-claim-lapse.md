# Stages 3-5: loss, claim, lapse and durability

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime not re-probed. Evidence: source-verified.

## Stage 3 - Loss

- `deriveNonCropLossCents` (`src/farmbench/engine/non-crop-insurance.ts:632`) accepts only a
  documented incident on the farm, an active event targeting the insured asset in the
  current year/tick window, or the asset book value fallback. A caller cannot invent a
  peril; a bare asset is flagged as `source: 'asset'` and gets the persisted coinsurance
  requirement (`nonCropRequiredCents` with `perilBacked: false`).
- Event loss is priced by `eventLossCents` (`src/farmbench/engine/events-breadth.ts`) and
  capped by both asset value and sum insured.
- The loss day is the recorded peril day: `nonCropObservedLoss`
  (`src/farmbench/tools/registry/insurance.ts:130`) reads the incident's opened date or the
  event's start tick.

## Stage 4 - Claim

- `file_non_crop_claim` (`src/farmbench/tools/registry/insurance.ts:1429`) and the claim
  read (`:1096`):
  - notice comes from `claimNoticeMet(lossAbsoluteDay, reportedAbsoluteDay,
    CLAIM_NOTICE_DAYS = 30)` - caller `lossDay` and `reportedDay` are echoed in
    `ignoredArgs` only (`insurance.ts:1443-1454`, `:1451-1454`); the previous INS-01
    (caller `lossDay` trusted) is resolved;
  - `claimPayoutCents` (`non-crop-insurance.ts:120`) applies coinsurance and the
    deductible, returns 0 for a lapsed or late policy, and returns 0 when `alreadySettled`;
  - one payout: `nonCropSettledClaimKey(policyId, evidenceReference, yearIndex)` is checked
    before payout and stamped with `[settledKey]: 1` after (`insurance.ts:1529-1546`,
    `:1620-1627`), and `ALREADY_FILED` refuses a replay;
  - the payout posts exactly one balanced cash/other-income ledger entry and refreshes cash
    from the ledger (`insurance.ts:1590-1619`);
  - the claim count increments, raising the next renewal premium.
- Late claim fails closed: `CLAIM_DENIED` with `noticeDays` and the state-derived loss day.
- `indemnityCentsFromPolicy` (`src/farmbench/engine/insurance-engine.ts:263`) has a live
  Night caller at `src/farmbench/engine/finance/insurance-night.ts:268`.

## Stage 5 - Lapse and durability

- `nonCropLapsedYear` (`non-crop-insurance.ts:198`) reads persisted `noncrop_lapsed:` markers;
  `policyActive` (`:166`) keeps a policy lapsed across the year reset unless a
  `noncrop_reenroll:` marker for the same year exists.
- Night posts the lapse notice `NON_CROP_LAPSED` once per year and skips the premium
  (`non-crop-insurance.ts:791-811`).
- A claim on a lapsed policy is denied with `CLAIM_DENIED` and reason
  `policy lapsed; re-enrol before claiming` (`insurance.ts:1569-1588`); the denial is
  observable in the result and notice.
- Durability: markers and funds live in `programsState`, which persists across ticks and
  the year boundary; the settled key includes the year, so a second year's claim on the
  same evidence is possible but requires a fresh loss event (the event window check is
  year-scoped).

Observability gap: `get_insurance_status` re-derives a subset of policy status inline
(`src/farmbench/tools/registry/observe.ts:1208-1249`) instead of calling
`nonCropPolicyStatus` (`non-crop-insurance.ts:880`), so coinsurance penalty and inspection
exclusions are never disclosed to the agent (see findings, Low).

# 115 Findings and fixes (ranked)

Technical and economic severity are stated separately where they differ. All items
**source-verified**; INS-01/INS-02 are the prompt's still-open items re-verified at
current owners.

## INS-03 (Critical, economic; High technical) — No inception: free cover until renewal day
`NonCropPolicyRecord` has no inception day/year (`non-crop-insurance.ts:404`);
`policyActive` is true before `renewalDay` (`:176`); premium posts only on the
renewal-day Night (`settleDueNonCropPremiums:779`). An agent enrolling with
`renewalDay=365` (or any future day) can claim all year having paid nothing, and can
enrol after a loss and claim the same day.
**Fix:** add `inceptionYearIndex/inceptionDay` to the encoded record (version the
prefix), stamp at enrolment in `insurance.ts#enroll_non_crop_policy`, require
`nonCropPremiumPaidKey(policyId, year)` present (or post premium at enrolment) before
`claimPayoutCents` may pay, and refuse claims with `lossDay < inceptionDay`.
**+ regression:** enrol day 10 `renewalDay=365`, advance to renewal Night → exactly one
premium posting, claim payable thereafter. **− regression:** enrol day 200, claim day 200
before any premium → `CLAIM_DENIED`/precondition, zero ledger entries.

## INS-04 (Critical, economic) — Peril-free loss + caller-set policy terms mint a payout
`deriveNonCropLossCents` asset branch returns `min(assetValue, sumInsured)` with no
incident/event (`non-crop-insurance.ts:659`); `sumInsuredCents`, `carriedCents`,
`deductibleCents` are caller-chosen at enrolment (`insurance.ts:1051`). Enrol
`carried=sumInsured, deductible=0` on any machine/structure and claim the asset value
(any year, once per reference) at a 1.5–2% premium rate.
**Fix:** delete the asset branch as standalone evidence (keep it only as a cap);
require incident/event evidence whose reference links to the insured asset; derive
`carriedCents` from asset book value and `deductibleCents` from a catalog per-class
table instead of caller args (echo them stripped if supplied).
**+ regression:** recorded machine fire on insured machine → claim pays coinsured,
deductible-subtracted amount once. **− regression:** no incident/event on the asset →
`NO_LOSS_RECORD`, ledger unchanged.

## INS-01 (High, technical+economic; prompt still-open) — Claim notice trusts caller `lossDay`
`claim_non_crop_loss` reads `lossDay` from args (`insurance.ts:1166`) and passes it to
`claimNoticeMet` (`:1264`); `get_non_crop_insurance` does the same (`:920`). Loss
evidence carries no day (`NonCropLossEvidence:514`), so `lossDay=today` always passes
the 30-day window even for a months-old incident.
**Fix:** add `evidenceDay` (incident `openedDay`, event start day) to
`NonCropLossEvidence` in `deriveNonCropLossCents`; handlers pass that day (asset-branch
evidence, if retained, must not be notice-eligible) and echo caller `lossDay` in
`ignoredArgs`.
**+ regression:** incident opened 10 days ago, claim today → `noticeMet=true`, pays.
**− regression:** incident opened 60 days ago, caller passes `lossDay=today` → denied,
`CLAIM_DENIED`, no posting.

## INS-02 (High, technical; prompt still-open) — Inspection has no live caller
`underwriterInspection`/`inspectNonCropPolicy` are called only from each other and
tests (grep over `src/`); no tool, Night pass, persisted `noncrop_inspection:` marker,
or premium/claim consumer exists (Stage 2 doc).
**Fix:** add `inspect_non_crop_policy` tool (or Night step in
`settlementSweepsNight`) that calls `inspectNonCropPolicy`, persists
`nonCropInspectionKey(policyId, year)` + exclusions, applies `premiumUpliftPct` in
`settleDueNonCropPremiums`, and blocks claims for excluded perils; publish via
`get_insurance_status`.
**+ regression:** machine below condition threshold → inspection stamped, renewal
premium uplifted, status shows exclusion. **− regression:** uninspected/excluded policy
claim → denied with enabling tool `inspect_non_crop_policy`, no payout.

## INS-05 (Medium, technical) — Lapsed-year recovery expires after the re-enrol year
`policyActive` requires `reEnrolledYearIndex >= yearIndex` (`non-crop-insurance.ts:191`)
after a lapse, so next year's premium is blocked and a fresh re-enrolment is silently
required every year (Stage 5 doc).
**Fix:** change the year rule to `reEnrolledYearIndex > lapsedYearIndex` (re-enrolment
after the lapse), keeping the day rule as the within-year gate.
**+ regression:** lapse y0, re-enrol y0, renewal day y1 → premium posts, claim pays.
**− regression:** lapse y0, no re-enrol → y1 premium blocked, claim `CLAIM_DENIED`.

## INS-06 (Medium, technical) — Incident evidence not asset-linked; events machines-only
Incident branch never checks the incident relates to the insured asset
(`non-crop-insurance.ts:608`); event branch requires `targetMachineId === policyId`
(`:642`), so structure perils are unreachable via events.
**Fix:** require incident records to carry the affected asset id and match `policyId`;
extend event targeting to structures (or document machine-only and route structure
perils through incidents with asset links).
**+ regression:** incident on insured structure id → pays capped loss. **− regression:**
incident on a different asset → `NO_LOSS_RECORD` for this policy.

## INS-07 (Low, technical) — Denials are ephemeral; `get_non_crop_insurance` reads as a claim
Denied claims return `CLAIM_DENIED` with unchanged state and no notice
(`insurance.ts:1290`), so deadlines/denials are invisible in status/alerts; the
`get_` tool computes a payout but mutates nothing, inviting misreading as a claim.
**Fix:** persist a `NON_CROP_CLAIM_DENIED` notice (policy, reason, deadline day) on
denial and surface last denial in `get_insurance_status`; clarify `get_` description
as advisory quote.
**+ regression:** late claim → denial notice persisted and visible next observation.
**− regression:** repeated identical denied claim does not mint duplicate notices.

# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized; runtime is **not re-probed**. Evidence is source-verified by file read and `grep`.

## Verified

- `preventedPlantingClaimKey` dedupes per policy/event/year and the filing handler returns `ALREADY_FILED` on a repeat (`insurance.ts:692-706`).
- `settleDuePreventedPlanting` pays once via an in-pass set plus a persisted `pp_paid:` marker (`insurance-engine.ts:447-550`).
- `insuranceAppealDecision` ignores caller amount/date keys; the registry builds the call from the persisted denial (`insurance.ts:813-842`).
- Crop notice window `CROP_CLAIM_NOTICE_DAYS = 3` is enforced through `cropClaimReadiness` and Night settlement (`insurance-engine.ts:753, 882-883`; `insurance-night.ts:310-338`).
- Ledger balance is asserted (`ledger.ts:377-407`).

## Not verified / gaps

- Non-crop notice uses caller `lossDay` (`insurance.ts:1166`) with only an upper bound (M1).
- Non-crop coinsurance uses a self-referential `requiredCents` (M2).
- No end-to-end simulation was run, so the economic magnitude of M1/M2 is not measured.

## rg queries used

- `preventedPlantingClaimKey|insuranceAppealDecision|cropClaimReadiness|coinsurancePenaltyFactor|CLAIM_NOTICE_DAYS|assertLedgerBalanced|buildObservation` over `src/farmbench` (`*.ts`)
- `settleDuePreventedPlanting|pp_claim|preventedPlantingPaidKey` over `src/farmbench`
- `ALREADY_FILED|claimKey|claim_prevented|preventedPlanting` over `src/farmbench/engine`

## Evidence summary

| Item | Class |
| --- | --- |
| Claim dedupe | source-verified |
| Appeal override ignoring | source-verified |
| Notice bypass (M1) | source-verified |
| Coinsurance gap (M2) | source-verified |
| Runtime behaviour | not re-probed |

## Enhancement pass

Re-verified by direct reads against the current tree:

- M1: `insurance.ts:1166` (`lossDay` from caller), `:1210-1219` (only
  `1..currentDay` bounds), `:1264` (notice check), `:1227-1230` (loss evidence
  resolution), `:1170-1172` (`ignoredArgs`).
- M2: `insurance.ts:1062-1066` (`carriedCents` clamped; `requiredCents = 0.8 *
  sumInsuredCents`), `non-crop-insurance.ts:60` (`COINSURANCE_REQUIRED_PCT`),
  `:67-80`, `:120-151`, `:874-878`.
- L1: `insurance.ts:1170-1172`.
- Stage 1: `claim_prevented_planting` `insurance.ts:596-747`, item id `:691`,
  `claimKey` `:692`, duplicate guard `:697-706`, funds write `:721-727`;
  `preventedPlantingDedupeKey` `insurance-engine.ts:398-414`, paid marker
  `:425-430`, `preventedPlantingClaimKey` `:438-444`,
  `settleDuePreventedPlanting` `:447-550`, duplicate notice `:465-493`,
  posting `:494-537`, marker write `:537-546`; Night call
  `finance/lending-night.ts:126`.
- Stage 2: `CROP_CLAIM_NOTICE_DAYS` `insurance-engine.ts:753`, notice test
  `:831-833`, `cropClaimReadiness` `:864-883` (`late_notice` at `:883`),
  non-crop window `non-crop-insurance.ts:100-117`,
  `finance/insurance-night.ts:310-338`.
- Stage 3: `appeal_insurance_denial` `insurance.ts:753-899`, persisted denial
  `:772-786`, already-granted guard `:799-810`,
  `insuranceAppealDecision` call `:813-825`, `ignoredArgs` `:833-842`,
  grant posting `:850-890`, result `:892-898`; engine
  `insuranceAppealDecision` `insurance-engine.ts:553-603`,
  `insuranceAppealAlreadyGranted` `:741-750`.
- Stage 5: settled key stamping `insurance.ts:1336-1342`,
  `assertLedgerBalanced` called at `engine/state/invariants.ts:1130`.

Corrected: none. Improved: M1's fix (asset-book-value source has no loss day;
evidence must carry one). Stale references: none material; all cited symbols
exist at or within a few lines of the cited locations.

Not re-verified: end-to-end simulation, so the economic magnitude of M1/M2
remains unmeasured.

Queries used: `settleDuePreventedPlanting`, `pp_paid`,
`insuranceAppealDecision`, `resolveNonCropLoss`, `claimNoticeMet`,
`cropClaimReadiness|late_notice`, `coininsurancePenaltyFactor` (read of
`non-crop-insurance.ts`), plus direct reads of `insurance.ts`,
`insurance-engine.ts`, `non-crop-insurance.ts`, `finance/insurance-night.ts`.

Evidence-class summary: all enhancement evidence is source-verified with
file:line; no runtime probe was run. Runtime not re-probed.

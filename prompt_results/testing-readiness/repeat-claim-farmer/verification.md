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

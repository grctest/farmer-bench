# Non-crop insurance claim farmer — agentic readiness audit

Audit of one narrow sales lens: policy encode/decode, the 80% coinsurance requirement and the 30-day claim-notice rule turn a damaged bin or structure into a real, bounded indemnity. Out of scope: home life and other tech trees.

## Scope and method

- Grounded in `lat.md/enterprise-economics#Upkeep, insurance, and lending`, `lat.md/information-programs#Insurance`, `lat.md/finance-night#Insurance and payroll`, `lat.md/events-markets#Event magnitude and breadth`, `lat.md/finance#Ledger`, `lat.md/tool-catalog#Money and risk`, `lat.md/simulation#Phase clock`, and root `README.md`.
- Caller chains source-verified over 601 TS files. The `--seed 1` CLI probe was attempted five times and blocked each time by injected `EIO`; no ledger delta observed or claimed.

## Verdict

**Gates work, bounded recovery has a hole.** Encode/decode round-trips, the 0.8 coinsurance factor and the 30-day notice are live and caller-attestation resistant, and one indemnity is posted with a duplicate guard. But `deriveNonCropLossCents` has an `asset` fallback that pays `min(asset value, sum insured)` with no incident or event, bypassing `eventMagnitude` — a claim on an undamaged insured asset can pay out (F-01, High).

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Policy integrity | [stage-1-policy-integrity.md](stage-1-policy-integrity.md) | Encode/decode round-trip; status exposes sum insured, share and notice day. |
| 2. Coinsurance | [stage-2-coinsurance.md](stage-2-coinsurance.md) | 0.8 requirement; a half-covered bin recovers 62.5%. |
| 3. Notice window | [stage-3-notice-window.md](stage-3-notice-window.md) | 30 days enforced; reported day forced to current day. |
| 4. Bounded recovery | [stage-4-bounded-recovery.md](stage-4-bounded-recovery.md) | Event path bounded by `eventMagnitude`; `asset` fallback bypasses it. |
| 5. Outcome | [stage-5-outcome.md](stage-5-outcome.md) | One cash posting and duplicate guard in code; probe blocked. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-04. |

## Cross-cutting facts

- `COINSURANCE_REQUIRED_PCT = 0.8` (`engine/non-crop-insurance.ts:60`), `CLAIM_NOTICE_DAYS = 30` (`:100`), `coinsurancePenaltyFactor` (`:67-80`), `claimNoticeMet` (`:103-115`), `claimPayoutCents` (`:118-141`).
- `encodeNonCropPolicy` (`:354-392`) / `decodeNonCropPolicy` (`:395-435`): encode has one production caller (`tools/registry/insurance.ts:894`); decode has ten (`non-crop-insurance.ts:443,679`, `observe-alerts.ts:622`, `programs.ts:848`, `finance/obligations-night.ts:160`, `tools/registry/observe.ts:1155`, among others).
- `nonCropPolicyStatus` (`:785-823`) exposes `sumInsuredCents`, `coinsurancePct`, `penaltyFactor`, `renewalDay`, `active` and premium.
- Claim tool `claim_non_crop_loss` (`tools/registry/insurance.ts:971`): `reportedDay = currentDay` (`:1045`), `resolveNonCropLoss` (`:1051`), `claimNoticeMet(lossDay, reportedDay, CLAIM_NOTICE_DAYS)` (`:1088`), `claimPayoutCents` (`:1106`), single `cash`/`other_income` posting (`:1130-1146`) and `ALREADY_FILED` guard via `settledKey` (`:1067-1084`).
- `eventLossCents` (`engine/events-breadth.ts:121-142`) bounds event losses by `min(1, eventMagnitude(...)) × exposure`; `eventMagnitude` (`:56-67`) is the published magnitude helper (also called from `community.ts:183,1115` and `market-system.ts:251`).
- `deriveNonCropLossCents` fallback at `non-crop-insurance.ts:598-603` returns `min(asset.valueCents, policy.sumInsuredCents)` with no incident/event — F-01.

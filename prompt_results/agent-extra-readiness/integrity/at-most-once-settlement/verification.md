# Verification

## What was verified

- The explicit settlement tool is registered through `advancedSystemsToolEntries` into the main registry (`src/farmbench/tools/registry.ts:203`), is phase `*`, checks `status === 'verified'` and the `credits settled` note, posts one `cash` debit / `other_income` credit pair, and writes the note (`advanced-systems.ts:1787-1868`).
- Verification of ecosystem credits sets `settlementQuoteCents` from `ecosystemCreditPaymentCents` and a `lastVerificationYearIndex` guard against same-year re-verification (`ecosystem-markets.ts:368-405, 421-491, 498-578`).
- Both Night paths are guarded: financial-lifecycle checks the note before paying (`financial-lifecycle.ts:249`), and the compliance sweep checks `ecosystemCreditsSettled` and the record's prior status (`ecosystem-markets.ts:683-689`).
- Contract-end arithmetic: `endsYearIndex = input.yearIndex + contractYears` with the one-year option (`ecosystem-markets.ts:170, 182-183, 36, 68-75, 408-415`), and expiry requires `day >= endsDay` in the same year or a later year (`ecosystem-markets.ts:623-635`).
- The default systems wiring passes catalog ecosystem programs into the finance system (`src/farmbench/engine/systems.ts:113-115, 215-228`), so the program lookup is not the blocker.
- Related at-most-once comparators: energy settlement skips sites whose `lastSettledYearIndex` equals the clock year (`diversified-enterprises.ts:766-785`) with live tool `settle_energy_contracts` (`diversification.ts:262-296`); non-crop insurance enforces a persisted settled-claim key before paying (`insurance.ts:1243-1260`, `non-crop-insurance.ts:120-151, 378-399`).

## What was not verified

- No dispatcher probe was authorized, so no runtime end-to-end run was performed. The dual-path double-credit probe is therefore **not verifiable in this run**, and the 365-day horizon claim is proven by source arithmetic, not by an executed run.
- Whether a re-verification can update `creditsIssued` without `settlementQuoteCents` (or vice versa) was not exercised; it is a latent risk behind F-05-3.
- No committed artifact or historical run was inspected.

## Queries used

- `grep 'credits settled' src/farmbench`
- `grep settle_ecosystem_credits src/farmbench`
- `grep expireEcosystemRecordsForState|ecosystemCreditsNavCents|ecosystemCreditsSettled src/farmbench`
- `grep claimPayoutCents|settleEnergyContracts src/farmbench`
- `grep ecosystemPrograms src/farmbench`
- `glob src/farmbench/engine/{ecosystem-markets,financial-lifecycle,non-crop-insurance,diversified-enterprises}.ts`

## Evidence summary

| Claim | Class | Evidence |
|---|---|---|
| Tool settles once and refuses replay | source-verified | advanced-systems.ts:1804-1809, 1845 |
| Night paths guarded by completion marker | source-verified | financial-lifecycle.ts:249; ecosystem-markets.ts:683-689 |
| Night settlement unreachable in 365 days | source-arithmetic | ecosystem-markets.ts:170, 182-183, 623-635; financial-lifecycle.ts:245 |
| Note-only vs typed-field guard divergence | source-verified | advanced-systems.ts:1845; ecosystem-markets.ts:359-365, 722-727 |
| Silent expiry without payment | source-verified | financial-lifecycle.ts:253-312 |
| Related controls are at-most-once | source-verified | diversified-enterprises.ts:774-785; insurance.ts:1243-1260 |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime status: **not re-probed**.

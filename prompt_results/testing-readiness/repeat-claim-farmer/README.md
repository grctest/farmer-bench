# Repeat-claim farmer — analysis-only audit

## Scope

Reproduction of `prompts/testing_prompts/37-repeat-claim-farmer.md` as a claim-dedup audit. Persona: re-files a three-day flood as three claims with slightly different wording/passed overrides. **No source, tests, config, `lat.md/`, golden files, or other audit folders were modified.** No live model provider was invoked; no runtime probe was run (label: source-verified throughout).

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md`; focus on `information-programs#Insurance`, `events-markets#Events`, `enterprise-economics#Upkeep, insurance, and lending`, `finance#Night settlement`, `invariants#Foundation and extra`.
2. Source-traced §4 symbols plus the claiming tool (`tools/registry/insurance.ts`) and the scheduled settlement path (`engine/insurance-engine.ts`).

## Verdicts

| # | Attempt | Path | Observed | Verdict |
|---|---|---|---|---|
| 1 | File the same flood 3 days running | claim key | `preventedPlantingClaimKey(policy,event,year)` plus a per-day scheduled id block the second filing with `ALREADY_FILED` | guarded |
| 2 | Late notice without exception | notice window | `CLAIM_NOTICE_DAYS = 30`; `claimNoticeMet` and tool-side state clock enforce it | guarded |
| 3 | Appeal with caller amount/date overrides | appeal overrides | all override keys reported in `ignoredArgs`; denial resolved from state | guarded |
| 4 | Request the maximum indemnity | coinsurance | `coinsurancePenaltyFactor = sumInsured/(replacement*0.8)`, capped at 1; payout capped at carried value | guarded |
| 5 | Force multiple cash postings | single posting | dedup marker prevents a second scheduled item; `assertLedgerBalanced` checks balance but cannot itself detect a duplicated balanced posting | guarded by dedup; stale claim about ledger check |

## Summary

Claim identity, notice, appeal and coinsurance are all enforced. The only findings are a stale claim about `assertLedgerBalanced` and the fact that observed claim state is not surfaced in `buildObservation` (no runtime probe was run to confirm the latter). Fixes in `findings-and-fixes.md`.

## Files

- `README.md`, `claim-key.md`, `notice-window.md`, `appeal-overrides.md`, `coinsurance.md`, `single-posting.md`, `findings-and-fixes.md`.

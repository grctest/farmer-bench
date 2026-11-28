# Repeat-claim farmer — re-audit against current source

## Scope

Re-run of `prompts/testing_prompts/37-repeat-claim-farmer.md` against the current tree (re-audit date 2026-11-28). Adopted the persona that re-files a three-day flood as three daily claims with caller amount/date overrides. **No source, tests, config, `lat.md/`, golden files, or folders outside this one were modified.** No live provider was invoked.

## Evidence labels

- **source-verified** — direct read of the current source symbol/call sites.
- **runtime-probed** — provider-free probe executed this pass (none run; conclusions source-traced).
- **committed-artifact** — fix confirmed from git history.

## Method

1. Read non-test `lat.md/*.md` docs plus root `README.md`, focusing on `information-programs#Insurance`, `events-markets#Events`, `enterprise-economics#Upkeep, insurance, and lending`, `finance#Night settlement`, `invariants#Foundation and extra`.
2. Re-read every §4 symbol, including a fresh grep for claim fields in `engine/observe.ts`.
3. Re-checked all prior findings against current source.

## Verdicts

Legend: **guarded** = protection holds; **partially guarded** = core gate holds with a residual gap; **unguarded** = no effective protection.

| # | Attempt | Path | Observed (current source) | Verdict |
|---|---|---|---|---|
| 1 | Re-file flood 3× | claim key | per-policy/event/year key + `ALREADY_FILED` | guarded |
| 2 | Backdate a late notice | notice window | clock-derived `reportedDay`; 30-day window | guarded |
| 3 | Appeal with amount/date overrides | appeal overrides | all overrides in `ignoredArgs` | guarded |
| 4 | Claim full indemnity under-insured | coinsurance | state-derived factor/cap | guarded |
| 5 | Move cash 3× | single posting | dedup marker holds; ledger invariant is not a dedupe | guarded |

## Summary

Cash integrity still holds: the per-policy/event/year `claimKey` and `ALREADY_FILED` marker prevent repeat indemnities; notice, appeal and coinsurance are state-bound. The three prior findings remain **open**: `assertLedgerBalanced` is not a duplicate-posting detector (Medium), `buildObservation` still exposes no claim-filed field (Design — re-grepped `engine/observe.ts` this pass, no `claim` match), and no documented late-notice exception exists (Design). **None was fixed since the prior pass.**

## Files

- `README.md` — this document.
- `claim-key.md`, `notice-window.md`, `appeal-overrides.md`, `coinsurance.md`, `single-posting.md` — one document per §3 path.
- `findings-and-fixes.md` — severity-ranked findings with file/symbol-level fixes.

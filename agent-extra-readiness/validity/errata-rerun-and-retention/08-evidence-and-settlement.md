# Stage 8 — Evidence and settlement

The question here is whether stale evidence is rejected and a non-harness replacement is blocked, or whether these are merely advisory notices.

## Fixed-seed evidence actually collected

| Command | Observed |
|---|---|
| `bun run farmbench run --seed 1` | 1460 ticks, `finalHash:718082a3115…`, `navCents:21175513`, exit 0 |
| `bun run farmbench run --seed 1 --driver scripted_farm_year` | exit 0, `harvestedCropLots:1`, `soldCropLots:1`, `cropSaleRevenueCents:439926`, `collectedEggLots:364` |
| `bun run farmbench season --season seed1 --provider scripted --model scripted-1 --seed 1 --days 365 --runs 1` | attempt `seed1:scripted-1:1:1`, `outcome:'interrupted'`, `failureClass:'round_budget'`, `excludedFromRanking:true`, archived under `data/runs/~scripted/.../archive.json`, exit 1 |

So a real 365-day season and archive are produced through the public CLI; the failing attempt is preserved and excluded by `isRankable`, which is correct. The failure class is `round_budget`, not `harness_error`, so no replacement is due for this attempt.

## Stale evidence after rule change

`bun run validity:gates -- probes/evidence-rules-v2.json` (changed `rulesHash`/`scoringHash` plus an `errata` requiring rerun) returned **exit 0** and `publishable:true`. The rerun helper has no caller, so the altered evidence is accepted unchanged. The alternative collector path (`--collect`) also has no policy fields and can only fail on unrelated missing V1–V5/V8 sections.

## Bad replacement

`probe-semantics.ts` showed the gate's answer: V2 passes a `provider_failure` outcome with an attested `replacementSeedSame:true`, while the helper that would reject it (`assertReplacementOnlyForHarnessError`) is never called from `evaluateValidityGates`. `probe-report.ts` showed the report's answer: the bad replacement is counted in `failures` and included in the all-attempts audit board, with no policy field that could block it.

## Advisory-only seams summary

| Seam | Enforced where | Effect on publication |
|---|---|---|
| `requiresRerunForRuleChange` | nowhere (0 callers) | none |
| `detectAdapterDrift` | unit test only | none |
| `assertReplacementOnlyForHarnessError` | unit test only | none |
| `replaceHarnessFailedAttempt` | exported API only, no production caller | none |
| `assertSeasonCloseable` | exported API + tests only; ignores non-harness replacement markers | none |
| `isRankable` / `shouldExcludeFromRanking` | leaderboards, reports, V2 | excludes failed attempts, but does not enforce rerun or replacement policy |

Verdict: **Advisory-only.** Stale evidence is accepted and a bad replacement is not blocked by any report or release path. The one real settlement effect — a failed attempt is excluded from ranking and its archive retained — comes from `rankability.ts`, not from the retention machinery. Fix: make the four helpers live in the V1–V9 evaluation, the leaderboard and the release workflow, as detailed in [findings-and-fixes.md](findings-and-fixes.md).

# Stage 8 — Evidence and settlement

## Fixed-seed 365-day evidence (probe P-B)

Five dispatcher-driven seasons at seed 1 (and its committed replicates) each completed 1460 ticks (365 days × 4 phases) and produced a schema-valid `FarmScoreBreakdown` with `outcome: 'completed'`:

| seed | outcome | profit cents | terminal NAV | finalHash prefix |
|---|---|---|---|---|
| 1 | completed | -5,634,594 | 20,951,406 | `c4863520…` |
| 1:replicate:2 | completed | -5,279,163 | 21,306,837 | `d32f42e7…` |
| 1:replicate:3 | completed | -5,178,792 | 21,407,208 | `18a8d104…` |
| 1:replicate:4 | completed | -5,687,426 | 20,898,574 | `293d51ad…` |
| 1:replicate:5 | completed | -6,651,190 | 19,934,810 | `177faf61…` |

Re-running seed 1 reproduced the hash exactly. This is observable evidence that full seasons run, settle, and produce rankable outcomes; the losses themselves are the known external-calibration gap recorded in `lat.md/validity-evidence.md`, not a rankability defect.

## Settlement of the ranking rules

- **Manifest creation:** `src/farmbench/season/attempt.ts:540-543` writes `excludedFromRanking` from `shouldExcludeFromRanking` on every executed attempt, so exclusion is durable evidence, not a transient label.
- **Aggregation:** `src/farmbench/season/orchestration.ts#medianNavByModel:575` skips non-rankable manifests.
- **Publication:** `season/reports.ts:120` / `results.ts:1192` filter; `results.ts:1039-1040` annotates small samples; `writeLeaderboard` writes a schema-validated, seed-free artifact.
- **Audit retention:** `SeasonReport.allAttemptsLeaderboard` keeps excluded attempts (`reports.ts:170-173`); `fallbackHarnessManifest` produces a non-rankable recovery manifest (`attempt.ts:197-261`).
- **Validity:** V2 checks that declared exclusions match policy (`gates.ts:294-334`) and that harness errors have same-seed replacements (`:317-323`).

## What works

The rank/exclude decision is observable end to end for real runs: a failed attempt is classified, excluded from the ranked board, retained in the audit board, and the artifact is sealed and seed-free. A 365-day season produces the evidence needed to apply these rules.

## What is broken

Evidence is collected but the *sample-size* decision is not enforced: a one-run board is written and published (P-H), and the release report claims publishability (P-E). Harness-replacement evidence is collected by V2 but there is no live production path that performs the replacement (F2). Manifest classification defaults an absent outcome to rankable (F3), so the evidence chain has a latent fail-open seam.

## Fix

Apply the F1/F2/F3 fixes in `findings-and-fixes.md`. Add a regression probe to `tests/unit` that builds boards with 4 and 5 ranked runs and asserts that 4 is refused by the publication path while 5 is accepted; add a caller assertion that `replaceHarnessFailedAttempt` is invoked by the orchestration harness-recovery branch.

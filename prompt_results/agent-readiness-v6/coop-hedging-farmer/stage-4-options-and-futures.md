# Stage 4 — Options and futures

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `open_option`, `settle_option`, `buy_futures`, `close_position` resolve once in advanced-systems. | src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries | source-verified | Pass |
| Reachable | Positions require catalog premiums/strikes and cash for margin. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | `settleOptionPosition` handles exercise/expiry; `futuresSettlementEntries` marks positions at Night. | src/farmbench/engine/options.ts#settleOptionPosition; src/farmbench/engine/market-system.ts#futuresSettlementEntries | source-verified | Pass |
| Effective | `optionPremiumCentsPerUnit`, `optionIntrinsicValueCents`, `optionTimeValueCents`, `shouldExerciseOption` derive marks from state; `FUTURES_INITIAL_MARGIN_RATE` bounds margin. | src/farmbench/engine/options.ts; src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE | source-verified | Pass |
| Observable / recoverable | Option/futures expiry deadlines published with enabling tools. | src/farmbench/engine/observe-alerts.ts#namedDeadlines | source-verified | Pass |
| Settled / durable | Balanced cash/NAV posting; positions validated at commit. | src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState | source-verified | Pass |
| Repeatable / economical | Second position cycle structurally available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.

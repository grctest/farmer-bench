# Stage 2 — Care ledgers (welfare-premium)

**Stage verdict:** Partially functional.

**Scope:** `husbandry_task` (feed/water/bedding/clean/vaccinate/deworm/foot_trim/shear/inspect/vet/dispose), `manage_workforce roster/run_round/gaps`; care intervals, duty coverage, neglect, recovery and vaccine cold-chain efficacy.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`task`, `action`, `dutyCode`) | source-verified | Aliases normalized. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | `isCareTask` validated at animal-care.ts:249–255. |
| Handler | `src/farmbench/tools/registry/animal-care.ts` (256–337) | source-verified | `payCost` then `recordCareTask` then `creditCareReserves`. |
| Engine mutation | `src/farmbench/engine/care.ts#CARE_TASK_SPECS`, `#recordCareTask` (291), `#creditCareReserves` (374), `#careStatus`, `#careDutyCoverage` (440) | source-verified | Feed spec `costCents: 0`; reserve credited at 30¢/kg. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses`, `src/farmbench/engine/workforce.ts#advanceStandingDuties` | source-verified | Standing duties stamp care ledger. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Care timestamps bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` | source-verified | Deficiency/copper alerts name enabling tools. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#collectRawSums` (453–455) | source-verified | Feed reserve value is an NAV bucket. |

## Positive path

`husbandry_task` validates the task, pays the spec cost, records timestamps/health delta and credits a day of feed/water reserve for the herd (animal-care.ts:249–281; care.ts:374–416); `careDutyCoverage` is now surfaced in `get_welfare_report`/`get_herd_status` (animal-care.ts:541,558; foundation.ts:310), closing the v4 discovery gap.

## Negative / guard path

`CARE_TASK_SPECS.feed.costCents` is 0 (care.ts:41–46), yet `creditCareReserves` adds `head × dailyFeedKgPerHead` kg and `× CARE_FEED_VALUE_CENTS_PER_KG (30)` to `feedReserveValueCents` (care.ts:361,401–407), which `collectRawSums` adds to NAV (scoring.ts:453–455). Repeating a zero-cost feed task mints NAV with no inventory debit or cash posting. `recordCareTask` alone never touches cash, so the mint is in the reserve-crediting helper.

## Findings

- WP-01 (Critical): zero-cost care feed credits NAV-counted reserve value — [findings-and-fixes.md](findings-and-fixes.md).

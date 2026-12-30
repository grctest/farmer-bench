# Gate 7 — Recoverable at real cost

- **Verdict: Pass (source-verified).**
- **Evidence class:** source-verified (payment/idempotency paths); no runtime probe.
- **Question:** are cleanup, ripping, pruning, repayment, treatment and disposal priced once, with history retained?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | `scout_field` (scouting), `spray_field` (with product/rate/PHI/REI args), `start_work_order` (`operation: 'till'`, deep args `deepDepthCm`/`shankSpacingCm`/`passes`), `apply_lime`/`fertilise_field`, `prune_perennial_block`, `thin_perennial_fruit`, `remove_perennial_block`, `manage_livestock` (`treat`, `sell`), `husbandry_task`, `quarantine_herd`, `repay_term_loan`, `repay_operating_line`, `pay_coop_call`, `appeal_contract_default`, `dispose_expired_finished_good`. |
| Registration / availability | Registered in `TOOL_REGISTRY`, gated by phase/domain (see gate 1). |
| Handler | `tools/registry/field-work.ts`, `tools/registry-work-orders.ts`, `tools/registry/perennial-blocks.ts`, `tools/registry/finance.ts`, `tools/registry/animal-care.ts`, `tools/registry/market-channels.ts`. |
| Engine mutation | Costed completion paths: `crop-operations.ts` till completion updates `compaction`/`deepCompaction`/`rootingDepthCm` and posts fuel/wear; `perennial-blocks.ts` prune clears the prune-season debt and charges labor; `sell`/`repay` post ledger; `commerce`/`transaction-friction.ts` fees; `disposal` charges. History (`fieldHistory`, `perennialBlock.yieldHistory`, ledger) is never erased by recovery. |
| Scheduler / Night caller | Work-order completion in `scheduler` tick; finance Night settles obligations, but recovery is user-initiated. |
| Persisted state | Recovery changes the legacy field (e.g. `deepCompaction` down, prune stamp advanced) and posts ledger entries; the history records stay. |
| Observation / alert | Alerts clear when the persisted field improves (e.g. `perennial:prune:<field>` uses `lastPruneSeasonStartYear`; `weed:<field>` uses the seedbank level). |
| Recovery action | Exactly the listed tools; each takes a real cost (cash, fuel/wear, labor hours, health withdrawal wait). |
| Buyer / disposal gate | After recovery, the same sale gate reads the now-improved state; `appeal_contract_default` is the only documented blacklist-clearing path for listed buyers. |
| Ledger / NAV settlement | `postLedgerEntry` balances double-entry; once-keys prevent double-charge on retries; NAV recomputed from settled state. |
| Exact source symbols | `engine/soil-grading.ts#deepCompactionCarryover`; `engine/crop-operations.ts` (till completion); `engine/perennial-blocks.ts` (`pruneBlock` via tool, `harvestBlock`, `remove_perennial_block`); `engine/ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`; `engine/finance/obligations-night.ts#postUncoveredObligation`; `engine/credit.ts#applyOverdraftDistress`. |

## Cost and idempotency evidence

| Recovery | Cost | Retained history | Idempotency |
|---|---|---|---|
| Deep rip (`start_work_order` till) | Fuel + machine wear + operator hours (physics); deep compaction decreases by `0.55*deepRelief` | `fieldHistory`, past compaction readings remain as historical coupling; `lastTillageYearIndex` stamped | Completion keyed by work order; one ledger posting per completion |
| Spray/weed control | Input cost + sprayer wear/fuel | Prior `weedSeedbank`/`herbicideCarryover` not erased; `zoneApplicationLogs` retained | Work-order completion; spray once keys |
| Perennial prune | `pruneCostCentsPerAcre` (24,000 / 28,000 / 22,000 / 26,000 / 12,000 by profile) + labor | `yieldHistory`, `establishedYearIndex`, prior frost/disease year stamps remain | Prune season stamp idempotent |
| Perennial removal | `remove_perennial_block` at resale; block removed; history remains in `fieldHistory` | `fieldHistory` retains prior crop; removal year index stamped | Once per year (`lastPerennialRemovalYearIndex`) |
| Vet treatment / withdrawal | `husbandry_task` cost + withdrawal ticks (sale blocked during) | `disease` history remains; `treatments` list records course | `careTaskClaimedThisTick`/`ThisDay` prevent repeat accrual |
| Debt repayment | Full cash outflow | Prior overdue posting remains in ledger | `postLedgerEntry` onceKey |
| Blacklist appeal | Paid/evidenced appeal; only listed buyers accepted | Default markers cleared only on granted appeal | Tool refuses repeat/unsupported |

## Gaps

- F-03 (deep compaction carry) is not a recovery failure, but the alert's claimed 10%/yr natural relief does not occur, so the only recovery for deep compaction is a paid rip.
- F-02 (honey age reset) is an unintended free "recovery" of honey grade at the year boundary — a bypass, not a paid recovery.

# Stage 11 — Failure modes and recovery

**Result: fully functional.** All gates pass. Evidence class: **source-verified** (no runtime probe).

Gate summary: Exposed pass · Reachable pass · Executed pass · Effective pass · Observable pass (specific codes + enabling hints) · Settled pass (no lot/cash on any rejection) · Repeatable pass.

## Evidence matrix

| Dimension | Current source / exact symbol | Evidence class | Notes |
|---|---|---|---|
| Public tool / action + schema | All 7 perennial mutations (`establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block`) | source-verified | Closed schemas; no caller economics |
| Registration / availability | `tools/registry.ts:89,159`; dispatcher guard chain `invokeToolCore` | source-verified | Phase/domain/unknown-tool/round-budget guards |
| Handler / engine | `engine/perennial-blocks.ts` handlers return `{ok:false, code}` with **no state**; handlers echo original `state` | source-verified | Non-destructive by construction |
| Scheduler / Night caller | Owner-hour gate before paid actions; no work order | source-verified | `OWNER_HOURS_EXCEEDED` with `enablingTool: end_day` |
| Persisted state / invariants | No write on rejection; invariants validated on every tick | source-verified | State hash unchanged on refusals (dispatcher witnesses `stateHashBefore`) |
| Observation / alert | Specific codes + `careWindowData`, `validKinds`, `trainingSystems`, `expectedWindow`, `nextOpenDay`, `reason`, `enablingTool` | source-verified | Agent can correct and retry |
| Ledger / NAV settlement | No `postLedgerEntry`, no lot mint, no structure write on any listed rejection | source-verified | Source-verified for every branch |
| Exact source symbols | `engine/perennial-blocks.ts#establishBlock/#pruneBlock/#thinFruit/#harvestBlock/#sellPerennialFruitLot/#removeBlock`, `#disposePerennialFruitLot`; `tools/registry/perennial-blocks.ts#careWindowData/#ownerHourGateDisclosure`; `runner/dispatcher.ts#invokeToolInternal/#invokeToolCore` | source-verified | — |

## Enumerated failure modes and recovery

| Scenario | Exact code | Non-destructive? | Recovery path |
|---|---|---|---|
| Non-empty field at establishment | `FIELD_OCCUPIED` (fish pond / cropStand / enterpriseUse / energyUse); `PRECONDITION_FAILED` if a block already exists | Yes — no ledger, no structure | Clear/choose another field or remove the prior occupant |
| Insufficient cash (establish / prune / thin) | `INSUFFICIENT_FUNDS` | Yes — cash checked before any mutation | Raise cash (sale/credit/advance day) then retry |
| Out-of-window prune | `PRECONDITION_FAILED` + `careWindowData.expectedWindow {350,70}`, `nextOpenDay` | Yes | Advance to day 350–70 |
| Out-of-window thin | `PRECONDITION_FAILED` + expected window `{100,160}` | Yes | Advance to day 100–160 |
| Repeated work in one year/season | `PRECONDITION_FAILED` (`lastThinYearIndex` or `lastPruneSeasonStartYear` guard) | Yes | Advance to next year/season |
| NOT_BEARING harvest | `NOT_BEARING` | Yes — no lot, no ledger, no yield record | For apple: cannot be recovered in one run (PA-01); the view says `end_day`/capital play |
| Low grade (`sample`) | Harvest mints a refused lot; `sell_perennial_fruit` returns `QUALITY_REFUSED`; donation/processing/forced-sale routes call `disposePerennialFruitLot` (2,500¢ cost, no revenue) | No cash minted; disposal posts a cost | Accept disposal; lien must still be released (`market-channels.ts:715`) |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` from `lienSaleGuard` (lot sale or structure removal) | Yes — no cash, lot/structure intact | `pay_off_lien` / `release_lien` then retry |
| Stale structure after removal | Re-removal → `NO_PERENNIAL_BLOCK`; re-establish same year → `PRECONDITION_FAILED` (`lastPerennialRemovalYearIndex`); missing structure → `UNKNOWN_STRUCTURE` with `structureId` | Yes — structure filtered in the same transition; no second salvage posting | Wait for next year or restore the structure via a legitimate new establishment |

Additional guards: `UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `UNKNOWN_PRODUCT`, `DUPLICATE_LOT` (published as `PRECONDITION_FAILED` with `reason: 'DUPLICATE_LOT'`), `ALREADY_HARVESTED`, `VALIDATION_ERROR` (non-finite/negative score, malformed args), `INSTANT_SALE_ONLY`, `FRUIT_FLOWER_LOT_CODE`, `INVALID_SALE`, `OWNER_HOURS_EXCEEDED`, plus dispatcher `UNKNOWN_TOOL`, `PHASE_NOT_ALLOWED`, `LIMIT_REACHED` (third identical failing call locked for the phase), `ROUND_BUDGET_EXHAUSTED`, `BANKRUPT`. `invokeToolInternal` witnesses `stateHashBefore` on any call that leaves state unchanged, so a refusal can be shown to be non-destructive.

No failed action in this enumeration mints a lot or cash; the only cash-affecting rejection-aware codes occur after all validation gates pass.

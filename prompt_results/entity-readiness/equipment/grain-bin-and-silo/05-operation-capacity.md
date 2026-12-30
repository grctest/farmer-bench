# Stage 5 — Operation and capacity

**Stage verdict: Partially functional — the synchronous fill/hold/draw path conserves bushels and prices shrink; the fill/draw work-order vocabulary is inert (F-03).**

## Evidence matrix

| Check | Result | Source | Evidence |
|---|---|---|---|
| 1,000 bu bin fills/holds/draws integer bushels | yes — quantities are integer bushels; `Math.round` in shrink | `storage-logistics.ts:1155`; `drying.ts:831` | source-verified |
| `storageCapacityAvailable` gates fill | yes | `storage.ts:2782-2802` | source-verified |
| overfill leaves state unchanged | yes — returns `UNSAFE_STORAGE` with the input state | `storage.ts:2903-2921` | source-verified |
| `advanceWetHoldingClocks` starts a countdown | yes — `wetHoldingClockAtHarvest`, sets hours/limit on entry | `storage.ts:2955-2990`; `storage-logistics.ts:959` | source-verified |
| Night shrink removes the right bushels | `grainNightShrinkLoss` (wet / staged / bin / prep / mixing) | `drying.ts:725-834`; `market-system.ts:690-700` | source-verified |
| >2 pt mixing limit | `binMixingDecision` refuses store/move; `binMixingSpoilageShare` prices at Night | `storage-logistics.ts:1331`, `:1380` | source-verified |
| fill/draw work orders bind hours and queue when blocked | **no** — `store_grain`/`draw_grain` declared but no creator/settler; capacity refusal is `queued:false` + `enablingTool: build_structure` | `scheduler/work-orders.ts:101-102`; `storage.ts:132-150` | source-verified (F-03) |
| overfill idempotent on retry | yes — same lot into same structure completes the record and returns `OK` without double count | `storage.ts:2790-2806` | source-verified |
| invariant keeps bushels conserved | `assertStorageAssignments` (occupancy, unit match) | `invariants.ts:919-1025` | source-verified |

## Trace

| Link | Symbol |
|---|---|
| Public tools | `store_grain` (`storage.ts:2661`); `manage_storage` actions `move`, `aerate`, `dry_batch`, `dry`, `clean_bin` |
| Handler | `store_grain` inline; `moveStorageLot` (`storage.ts:2025`); `aerateStorage` (`:1795`) |
| Engine | `storageCapacityAvailable`, `transferGrainLot` (`storage-logistics.ts:1083`), `binMixingDecision`, `grainNightShrinkLoss` |
| Night caller | `market-system.ts` Night shrink + wet clock; `drying.ts` `grainNightShrinkLoss` |
| Persisted | `lot.storageStructureId`, `quantity`, `moisturePct`, `wetHoldingHours`, `storageQuality` |
| Invariants | capacity, unit match, wet-clock consistency (dry lot must not keep clock) |
| Observation | `grainStorageView` used/free, riskSummary (heating/sample/wet) |
| Ledger | store/move cash-neutral; fan charges `postLedgerEntry` |
| Gap | dead work-order vocabulary (F-03); night mixing share mostly pre-empted by the store gate (F-09) |

## Notes

- Overfill is refused, never partially accepted, so grain cannot be silently
  discarded.
- A dry lot still carrying a wet-holding clock is rejected by the invariant
  hub (`invariants.ts:957-975`), which guards against stale timers.

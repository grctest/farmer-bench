# Stage 4 - Baling and storage

Turning a cured windrow into a provenance lot plus an ordinary `hay` inventory lot, with storage cost and Night spoilage. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `manage_forage action=schedule operation=bale_forage` on the single entry | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` | source-verified | Pass |
| Reachable | Requires a ready windrow; maturity/salvage gates and moisture bands come from `FORAGE_CROPS`; wet bales are admitted as risk lots rather than silently rejected | `src/farmbench/engine/forage.ts#FORAGE_CROPS`; `#WET_BALING_SEVERE_MOISTURE_PCT` | source-verified | Pass |
| Executed | `baleForage` writes a forage lot linked to an inventory lot id, with quantity/value/moisture/quality, storage id and a provenance record | `forage.ts#baleForage`; `#applyForageWorkOrderCompletion` | source-verified | Pass |
| Quality | Bale quality factor is bounded 0.75..1 from machine condition and completed fraction; it never amplifies quality | `forage.ts#forageBaleQualityFactor` | source-verified | Pass |
| Unique IDs | Lot ids derive from the forage sequence and are bounded by `MAX_FORAGE_LOTS` (24); fields by 24; tests by 24 | `forage.ts:198-200` | source-verified | Pass |
| Storage cost | Baling charges through the `pay` helper and storage capacity is validated by `FORAGE_STORAGE`/`FORAGE_STORAGE_CAPACITY_KG` | `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE`, `#FORAGE_STORAGE_CAPACITY_KG` | source-verified | Pass |
| Night spoilage | Each lot loses a profile-, moisture- and quality-scaled share per Night; inventory quantity is consumed; depleted lots leave the seam; wet bales carry a combustion draw with a balanced loss posting and an actionable notice | `forage.ts#advanceForageNight` (`:702-813`) | source-verified | Pass |
| Ledger consistency | Combustion posts `losses` debit / `inventory` credit; ordinary spoilage consumes inventory quantity without a corresponding ledger loss | `forage.ts:727-729` vs `:762-781` | source-verified | F23-A (Low) |
| Observable | `manage_forage status` reports lots; `FORAGE_COMBUSTION` and feed-shortfall notices are filed | `forage.ts:782-794,661-676` | source-verified | Pass |
| Invariants | Bounded fields/lots/tests, unique ids and inventory linkage are validated by `assertForageState` from the invariant hub | `src/farmbench/engine/state/invariants-extra.ts#assertForageState`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |

## Notes

- F23-A: ordinary spoilage changes lots and inventory but posts no loss, while spontaneous combustion does. The value difference surfaces in lot-based NAV but not on the inventory ledger account; exact fix and regressions are in [findings-and-fixes.md](findings-and-fixes.md).
- Wet bales are a first-class risk state with recovery through `manage_forage`/`sell_forage` rather than a dead-end rejection (source-verified).

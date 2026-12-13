# Stage 6 - Quality aging

**Verdict: Executed and Effective in source. Storage-age loss and grade aging have one writer per lot class and settle into the sale grade.**

Two Night writers split by lot class: `advanceStoredCropQuality` (agronomy pass) ages lots carrying a `storability` record and flower lots; the market-system shrink ages grain/oilseed lots and writes `storageLossPct` only when no storability record exists, so a lot is not aged twice. Sale-side grade then reads the persisted storage loss and mixing spread through `grainGradeAfterAging` and `settlementGradeAfterStorage`, and elevator moisture disposition settles drying credit.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | no dedicated tool; state flows into sale | `sell_spot` / elevator tools read the persisted grade | source-verified |
| Executed | agronomy aging writer | `advanceStoredCropQuality` (`crop-quality.ts:1218`) called `agronomy.ts:2150-2155` |
| Executed | market shrink writer | `market-system.ts:600-760` |
| Effective | one writer per lot class | market writer skips lots with `storability` (`market-system.ts:737-748` comment + code), agronomy owns them | source-verified |
| Effective | storage-age thresholds | `storedOrdinal` + `storageQuality.storability` (`crop-quality.ts:1320-1330`) | source-verified |
| Effective | grade aging | `grainGradeAfterAging` (`markets.ts:1188`) at `market-system.ts:714-722` | source-verified |
| Effective | mixing spread grade | `settlementGradeAfterStorage` (`elevator.ts:1173`) at `market-system.ts:723-727` | source-verified |
| Effective | root-weight conversions | root lots skipped by market shrink (`market-system.ts:616-620`), aging uses root quantities | source-verified |
| Effective | elevator moisture disposition | `elevatorMoistureDisposition` (`elevator.ts`) | source-verified |
| Settled | storage loss ledger post | `market-system.ts` storage debit and sale value |
| Observable | storage loss on the lot record | `storageLossPct` (`market-system.ts:737-748`, `crop-quality.ts`) |
| Repeatable | same-night idempotency | agronomy stamps `lastFlowerDecayOrdinal` / stored ordinal; market shrink runs once per Night | source-verified |
| Runtime | a season of storage | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Root lots are not double-shrunk | `if (rootLot) return lot` (`market-system.ts:613-620`) | source-verified |
| Market writer defers to the storability writer | `nextStorageQuality` only when `storability === undefined` (`:737-748`) | source-verified |
| Sale grade consumes persisted loss and spread | `grainGradeAfterAging`, `settlementGradeAfterStorage` (`:714-727`) | source-verified |
| Flower aging is vase-life based | `advanceFlowerQuality` branch (`crop-quality.ts:1240-1310`) | source-verified |

## Gaps

- The exact storage-age threshold values were not re-derived line by line; only the writer split and the grade hand-off were verified.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.

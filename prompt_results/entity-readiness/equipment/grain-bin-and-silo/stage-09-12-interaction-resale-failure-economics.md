# Stages 9-12: crop interaction, resale/NAV, failure recovery, economics

## Evidence matrix

| Stage | Tool/action & schema | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 9 Grade after storage | Night shrink | every ruleset | market Night pass | `grainGradeAfterAging`, `settlementGradeAfterStorage` | `market-system.ts:599-612` | lot `grade` | n/a | value repriced | `crop-quality.ts#grainGradeAfterStorageDays` (2782) | source-verified |
| 9 Mycotoxin / sample grade | sale outlets | all grain outlets | `effectiveGradeForLot` (970) | grade -> `sample` at index >= 50 | sale path | grade | readout `sampleGradeSuspected` | price | `drying.ts#mycotoxinRiskIndex` (918) | source-verified |
| 9 Bin entry safety | `enter_bin` | storage domain | `bin-entry.ts#performBinEntry` (173) | records entry | n/a | `binEntrySafety` | `binEntryAllowed` reasons | n/a | `drying.ts#binEntryAllowed` (1437) | source-verified |
| 10 Resale | `sell_structure` / auction tools | machinery + auction domains | `machinery.ts` (807,1567), `machinery-auction.ts` (199) | removes asset, posts cash | n/a | resale at condition | n/a | posts once | `machinery.ts#resaleValueAtCondition` (488), `#auctionRealisedGrossCents` (1822) | source-verified |
| 11 Failure modes | multiple coded refusals | storage domain | `storage.ts` | none on refusal | n/a | unchanged on refuse | codes `STRUCTURE_FAILED`, `UNSAFE_STORAGE`, `PEST_CONTAMINATED_LOT` | n/a | `storage.ts` (1894); `storage-logistics.ts#storagePestBuyerGate` (606) | source-verified |
| 12 Economics | n/a | n/a | n/a | n/a | n/a | n/a | n/a | n/a | not verifiable | not re-probed |

## Trace notes

**Stage 9 - interaction with crops (functional).** Stored lots are regraded at Night from
real days and loss (`market-system.ts:599-612`), and the sample-grade gate
`effectiveGradeForLot` returns `sample` when the mycotoxin index reaches
`SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50` (`drying.ts:856,970-1064`). Co-storage contagion is
stamped at Night (`drying.ts#applyCoStoredRiskIndexesNight`, 1192-1244) and priced at sale.
Bin entry enforces O2/crusting/harness/observer (`drying.ts:1437-1451`,
`bin-entry.ts:207`).

**Stage 10 - resale, auction and NAV (functional).** `resaleValueAtCondition` prices from
the stable full-condition basis (`machinery.ts:488-500`) and `auctionRealisedGrossCents`
derives the hammer from book x condition x hours x age x seeded noise - never a caller
price (`machinery.ts:1822-1878`). Both are called from live handlers
(`machinery.ts:807,1567`; `machinery-auction.ts:199`).

**Stage 11 - failure modes and recovery (partial).** Coded refusals exist for failed
structure (`STRUCTURE_FAILED`), overfill (`UNSAFE_STORAGE`), pest contamination
(`PEST_CONTAMINATED_LOT`, `storage-logistics.ts:365-366,606-623`), and unsafe bin entry.
The overfill and failed-structure refusals return `state` unchanged
(`storage.ts:1894-1905`). Double-sale invariants live in
`state/invariants.ts#assertStateInvariants` (not re-read line by line).

**Stage 12 - profit and repeatability (not verifiable).** A source-only audit cannot
reconcile a 365-day storage year. Fixed evidence setup: seed 42, current ruleset,
"standard diversified farm", 365 days. Not re-probed; no harness run was authorized.

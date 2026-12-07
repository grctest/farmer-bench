# Stages 9-12: crop interaction, resale/NAV, failure recovery, economics

## Evidence matrix

| Stage | Tool/action & schema | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 9 Dried lot -> grade | `dry_batch` | storage | `dryBatch` (950-981) | moisture/grade/value persisted | later Night aging | lot fields | heat stamp | value | `crop-quality.ts#grainGradeAfterStorageDays` (2782) | source-verified |
| 9 Mycotoxin after drying | sale outlets | all grain outlets | `effectiveGradeForLot` (970) | grade -> sample at >= 50 | sale | grade | readout | price | `drying.ts#mycotoxinRiskIndex` (918) | source-verified |
| 9 Conservation | `dry_batch` | storage | `dryGrainLot` (450) | dry-matter conserving | n/a | quantity from moisture | shrink disclosed | reprice | `drying.ts#estimateDrying` (144) | source-verified |
| 10 Resale | `sell_structure` / auction | machinery + auction | `machinery.ts` (807,1567); `machinery-auction.ts` (199) | removes asset | n/a | condition basis | n/a | posts once | `machinery.ts#dryerResaleValueCents` (1935), `#withDryerDisposed` (1964) | source-verified |
| 11 Failure modes | `ALREADY_DRY`, `NO_DRYER_FUEL`, `INSUFFICIENT_FUNDS`, `UNSAFE_STORAGE`, `DRYER_BROKEN` | storage | `dryBatch` | none on refusal | n/a | unchanged | specific codes | n/a | `storage.ts` (883-1010) | source-verified |
| 12 Economics | n/a | n/a | n/a | n/a | n/a | n/a | n/a | n/a | not verifiable | not re-probed |

## Trace notes

**Stage 9 - interaction with crops (functional).** The dried lot's moisture is persisted and
its grade set by `grainGradeAfterDrying` (`storage.ts:960-981`); the sample-grade gate then
applies at every outlet from persisted moisture/wet-hours/temperature/DON
(`drying.ts:970-1064`). Shrink is dry-matter conserving
(`estimateDrying`, `drying.ts:161-163`). Heat damage is stamped once and cannot compound
on a repeated call (`dryingHeatDamageApplies`, `drying.ts:1566-1573`).

**Stage 10 - resale, auction and NAV (functional at the helper level).** `dryerResaleValueCents`
prices from the stamped full-condition basis (`machinery.ts:1935-1947`), `dryerAuctionSettlement`
applies commission/transport (`machinery.ts:1953-1957`), and `withDryerDisposed` removes the
asset so a second disposal cannot price it twice (`machinery.ts:1964-1969`). Live sale
handlers were not traced to a dryer-specific outlet.

**Stage 11 - failure modes and recovery (partial).** Refusals are specific and
non-destructive: `ALREADY_DRY`, `NO_DRYER_FUEL`, `INSUFFICIENT_FUNDS`, `UNSAFE_STORAGE`,
`DRYER_BROKEN` (`storage.ts:883-1010`). Recovery for `DRYER_BROKEN` is incomplete because the
named `repair_dryer` tool is unregistered (see stages 5-8).

**Stage 12 - profit and repeatability (not verifiable).** Fixed setup seed 42, current
ruleset, "standard diversified farm", 365 days. Not re-probed. The commercial-drying
comparison (`commercialDryingFeeCents`, `drying.ts:1586-1611`) is available as a helper but
profitability is not established from source.

# Stage 3 — Breeding windows (manage_livestock action=breed method=natural|ai, pregnancy_check, parturition)

**Stage verdict:** Partially functional. The engine windows, conception roll, fees, gestation advancement and CIP parturition genetics are implemented and persist. The advertised AI method and catalog sire are unreachable through the exported `manage_livestock` schema (BG-C1), and nightly calving adds head without book value (BG-H4). Evidence: source-verified.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Fail for AI/sire | `method`, `sireId`, `semenSku`, `herdId` absent from exported `manage_livestock` schema (BG-C1). `pregnancy_check` and `parturition` are actions of the same tool, so `action` is exposed but the herd cannot be targeted. **source-verified + committed-artifact** |
| Reachable | Partial | `breedLivestock` checks `BREEDING_WINDOWS` and `breedingReady` (`registry-livestock-husbandry.ts#breedLivestock`, lines 323–375): species window cow 450 d/2.5 cond/283 d, ewe 240/2.5/147, doe 240/2.5/150, sow 240/2.5/114 (`livestock-breeding.ts#BREEDING_WINDOWS`, lines 39–44). Defaults `method = 'natural'` when absent (line 378). **source-verified** |
| Executed | Pass (natural), Fail (AI via provider) | AI branch posts fee `SEMEN_FEES_CENTS` (1,500/3,500/6,000; `livestock-ration.ts#SEMEN_FEES_CENTS` 518–522) and rolls `conceptionProbability` with tank/heat/weather (440–490); natural service rolls `heatDetection:'none'` (529–564). **source-verified** |
| Effective | Pass | Successful service sets `breeding: {status:'bred', daysBred:0, species}`, persists `breedingInputs` (sireId, sireBirthWeightKg, technicianId, nitrogenTankLevelPct) and appends a catalog sire genetics record (621–637). Only `advanceHerdGestation` advances `daysBred` at Night (`livestock-breeding.ts#advanceHerdGestation` 237–340). **source-verified** |
| Observable/recoverable | Pass | `CONCEPTION_FAILED` names method, semen SKU, probability, tank and fee with note 'fee spent, herd still open'; `BREEDING_NOT_READY` names the exact failed floor; `NOT_DUE` reports `dueInDays`. **source-verified** |
| Settled/durable | Partial | Fees posted through `postLedgerEntry` with debit `veterinary`/credit `cash`, cash re-derived from ledger (`registry-livestock-husbandry.ts` 461–477, 730–751). Night calving adds `head: herd.head + litter` but no `valueCents` (`livestock-breeding.ts:328`; parturition tool 1543). **source-verified** → BG-H4 |
| Repeatable/economical | Partial | Third strike on identical failing calls locks only until next phase; idempotency content-hash (`dispatcher.ts#invokeToolCore`). One cow gestation 283 d fits inside 365 d, so a day-1 service can calve in-season. |

## Complete trace

- **Public tool / action / schema:** `manage_livestock action=breed` with `method=natural|ai`, optional `sireId`, `semenSku`, `heatDetection`, `nitrogenTankLevelPct`, `technicianId` (all read by `breedLivestock` but absent from exported schema); `action=pregnancy_check`; `action=parturition`/`calving`.
- **Registration / availability:** `manage_livestock` order 81, `livestock` domain, phase `M/A/E`, `available: state.livestock.length>0`, `prerequisite:'livestock'` (`livestock.ts#livestockToolEntries`). `sell_product`/`send_to_processing` share the livestock-only gate (`registry.ts#LIVESTOCK_ONLY_TOOLS`).
- **Handler:** `registry-livestock-husbandry.ts#breedLivestock`, `#pregnancyCheckLivestock` (679–768), `#parturitionLivestock` (1469–1578); action table `HUSBANDRY`/depth hand-off (`tool-plumbing.md#Livestock action tables`).
- **Engine mutation:** `livestock-breeding.ts#breedingReady`, `#advanceGestation`, `#advanceHerdGestation`, `#gestationLossProbability` (357–373), `#thiConceptionPenalty` (346–350); `livestock-ration.ts#conceptionProbability`, `#heatFertilityFactor`; `livestock-genetics.ts#sireGrowthEpdKg`, `#epdAdjustedBirthWeightKg`, `#dystociaRisk` caller.
- **Scheduler / Night caller:** `advanceHerdGestation` is invoked by the Night herd path (`lat.md/livestock-systems.md#Genetics and breeding`, live-vs-advisory split). The `BREED-*` scheduled row is `forecastOnly: true` (`registry-livestock-husbandry.ts:574`) so it must never settle a second birth; the real authority is `breeding.daysBred`.
- **Persisted state / invariants:** `herd.breeding`, `herd.breedingInputs`, `herd.litterAccumulator`, `herd.daysSinceBirth`, `state.genetics.records`, `state.scheduled`. Fractional litter accumulator converges 1.5-lamb ewes instead of rounding up (`livestock-breeding.ts:305–330`).
- **Observation / alert:** `get_herd_status` detail exposes breeding state, calving due, withdrawal; `Observation` surfaces deadlines. **source-verified**
- **Ledger / NAV settlement:** service/pregnancy/vet fees are balanced postings; cash re-derived from ledger. Calf value: head added without `valueCents` (BG-H4).
- **Evidence class:** source-verified throughout.

## Notes

- Gestation-loss roll is live on Night: baseline 0.01 plus 0.06 for thin/overconditioned, 0.04 below 70% health, 0.05 under disease, plus THI penalty capped at 0.15, total capped 0.25 (`gestationLossProbability`). A lost pregnancy reopens the dam and mints no newborn (`advanceHerdGestation` 312–322) — correct. **source-verified**
- `pregnancyCheckLivestock` records a durable `preg_check` outcome and posts 1,500 cents; it is a paid readout, not a conception mutation. **source-verified**
- For embryo-transfer recipients, the forecast-only parturition row is written by `transferEmbryo` (`advanced-reproduction.ts:456–476`) and the real birth is still Night `daysBred` (stage 4). **source-verified**

# Stage 11 – Storage: ideal conditions, rot by condition, spoilage-to-price

**Stage question:** Does sorghum store to 13–13.5%, rot fastest wet and warm at Night, spread damage after a moisture mismatch, push a damp lot toward sample grade via mycotoxin, conserve dry matter when drying, and gate bin entry?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – storage/dry/aerate/bin tools | source-verified |
| Reachable | Pass – bin, dryer, lot | source-verified |
| Executed | Pass – Night advances stored quality | source-verified |
| Effective | Pass – spoilage reduces bushels and grade → price | source-verified |
| Observable & recoverable | Pass – grain readouts, heating alerts | source-verified |
| Settled & durable | Pass – inventory shrinks, lot regraded | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Safe storage moisture | `drying.ts:93` (`safeStorageMoisture`) | SV | uses profile 13–13.5 |
| Drying estimate / plan | `drying.ts:144` (`estimateDrying`), `:713` (`planDryerBatch`) | SV | live |
| Aeration equilibrium | `drying.ts:809` (`aerationEquilibriumMoisturePct`) | SV | live at `drying.ts:1752` |
| Mycotoxin risk | `drying.ts:918` (`mycotoxinRiskIndex`) | SV | live |
| Bin entry gate | `drying.ts:1437` (`binEntryAllowed`); `bin-entry.ts` | SV | state-derived safety |
| Stored quality advance | `crop-quality.ts:1218` (`advanceStoredCropQuality`); `agronomy.ts:2139` | SV | live |
| Grade after storage days | `crop-quality.ts:2782`; `market-system.ts:232` | SV | live |
| Wet holding clocks | `storage-logistics.ts:788`; `market-system.ts:415` | SV | live |
| Silo heating risk | `storage-logistics.ts:1018`; `market-system.ts:553` | SV | live |
| Bin mixing spoilage share | `storage-logistics.ts:1207`; `drying.ts:314` | SV | live |
| Grain night shrink | `drying.ts` `grainNightShrinkLoss`; `market-system.ts:561` | SV | live |
| Spoilage to price | lot regraded → `settledLotPriceCents` | SV | chained |

## Trace

Night (`market-system.ts`) → `advanceWetHoldingClocks` → `siloHeatingRisk`/`grainNightShrinkLoss`/`binMixingSpoilageShare` → `advanceStoredCropQuality` regrades lot → `grainGradeAfterStorageDays` → persisted lot grade/moisture/quantity → sale `settledLotPriceCents` earns less for a damaged lot.

## Source-verified specifics

- The 13–13.5% safe band and 18% severe gate come from sorghum's own grain-handling profile, not corn's (`grain-handling.json:115-129`).
- Drying is dry-matter conserving and bin entry is gated by persisted safety state, not a free action (`bin-entry.ts`).

## Gaps

- The exact rot-rate curves were not numerically reproduced; they are shared storage machinery parameterised by the sorghum profile. No probe.

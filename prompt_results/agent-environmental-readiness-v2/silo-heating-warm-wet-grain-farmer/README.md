# Silo-heating warm-wet-grain farmer - agentic readiness audit

Prompt: `prompts/environmental-prompts/66-silo-heating-warm-wet-grain-farmer.md`
Lens: warm wet grain self-heating in bins, with a lower threshold for oilseed and a nightly bushel loss rather than a notice.
Evidence basis: source-verified static audit of current `src/farmbench`; runtime not re-probed (no dispatcher probe, no live model provider, no full test suite). Fixed setup if runtime were used: `--seed 1`, current ruleset, "standard diversified farm", 365-day horizon.

## Overall verdict

**Partial.** Heating is a real nightly bushel and value loss with a balanced ledger posting and a matching notice, and the oilseed gate is lower than the grain gate in both the Night predicate and the storage readout. But ambient warmth never reaches stored grain temperature, a wet oilseed lot is judged by the grain gate until it is binned, staged wet lots are missing from the observation storage view, and the `silo_heating` event is an unimplemented proposal.

## Technical result

- Thresholds: `SILO_HEATING_GRAIN_THRESHOLDS` = 20% / 20 C / 24 h; `SILO_HEATING_OILSEED_THRESHOLDS` = 15% / 15 C / 12 h (`src/farmbench/engine/storage-logistics.ts:1029-1048`).
- Predicate: `siloHeatingRisk` picks the gate from the `oilseed` flag (`1050-1078`); `siloHeatingRiskLots` reads `storageQuality.handlingClass` (`1080-1109`).
- Night loss: `heating = wetBin && siloHeatingRisk(moisture, grainTemperatureC ?? 25, hours, oilseed)`, `siloHeatingLossBu` at 0.2%/night, applied to quantity and value, posted as a realized `heating` loss to the ledger, and noticed with the realized cents (`src/farmbench/engine/market-system.ts:560-720`, `770-790`; `src/farmbench/engine/storage-logistics.ts:1150-1163`).
- Mitigation: aeration lowers moisture toward the air equilibrium, stamps the air temperature and posts fan cost (`src/farmbench/engine/drying.ts:2140-2230`; `src/farmbench/engine/storage-logistics.ts:93-113`); drying lowers moisture and clears the wet clock when dry (`src/farmbench/engine/drying.ts:430-452`).
- Broken/partial: no ambient-weather coupling of grain temperature (SH-3); pre-bin oilseed uses the grain gate (SH-1); staged wet lots absent from the storage slice (SH-2); dead event proposal and helper (SH-4); duplicated 25 C assumption with a 20 C sale-gate divergence (SH-5); mislabelled `wetHolding` summary (SH-6).

## Economic result

Runtime not re-probed, so no measured profit. Statically: a heating lot loses 0.2% of bushels per night (compounding) plus prep-multiplied spoilage, its value falls with the quantity, and the loss posts to the ledger, while aeration costs 120 cents/fan-hour (`src/farmbench/tools/registry/storage.ts:271`). The aerated-vs-unaerated counterfactual is unmeasured and no dedicated lens exists.

## Document index

| File | Stage |
|---|---|
| [01-orientation.md](01-orientation.md) | Orientation: moisture, temperature, wet hours, heating flag |
| [02-threshold.md](02-threshold.md) | Shared grain and lower oilseed thresholds |
| [03-night-loss.md](03-night-loss.md) | Nightly bushel debit vs notice |
| [04-mitigation.md](04-mitigation.md) | Aeration/drying clearing the flag |
| [05-profit.md](05-profit.md) | Warm wet year vs aerated counterfactual |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes |
| [verification.md](verification.md) | What was verified, how, and what was not |

## Finding counts

Critical 0, High 0, Medium 3, Low 3 (see [findings-and-fixes.md](findings-and-fixes.md)).

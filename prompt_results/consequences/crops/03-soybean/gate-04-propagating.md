# Gate 4 - Propagating (soybean)

**Verdict: Partial.** Rotation, shared bins, apiaries and buyer identity
propagate real soybean failure. Field-to-field pest spread does not exist.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Harvest, storage, sale, spray, hive placement/rental, planting of the successor. |
| Registration and availability predicate | `TOOL_REGISTRY`; successor planting in `registry-work-order-planting.ts`. |
| Handler | `crop-completion-harvest.ts` (history + N credit), `field-history.ts`, `crop-quality.ts#refinedRotationQualityFactor`, `market-system.ts` bins, `bees.ts#pollinationFactor`. |
| Engine mutation | Harvest appends a history row and adds the legume N credit to `field.soil`; next planting reads `initialQuality`/tick quality; shared bins mix lots; pollination contracts move hives. |
| Scheduler/Night caller | `agronomy.ts` :1992 (`refinedRotationQualityFactor`), `market-system.ts` Night bin pass, `tick.ts#runTick`. |
| Persisted state | `fieldHistory`, soil N/nitrate/ammonium, bin resident moistures, apiary contracts, lot identity record, receivables. |
| Observation/alert | Rotation/pathogen pressure is not separately alerted; pollination projection (:3599) and bloom-spray alert (:1485) expose the apiary path. |
| Recovery action | Rotate away, sell/divert, clean bin, add hives. |
| Buyer/disposal gate | `settledLotPriceCents`, `markets-specialty.ts` IP gates. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `crop-completion-harvest.ts` :617-640, :1434-1439; `crop-quality.ts#refinedRotationQualityFactor` (:640-675), `#rotationPathogenPressure` (:1685), `#rotationWeedPressure` (:1715); `field-history.ts#legumePredecessorQualityCredit` (:75, no production caller); `storage-logistics.ts#binMixingSpoilageShare` (:1239); `bees.ts#pollinationFactor` (:700). |
| Evidence class | source-verified. Runtime not re-probed. |

## Real propagation paths

- **Next crop:** a harvested soybean row gives the successor the +2%
  quality credit (`last === 'soybean'` branch) and the 40 lb/ac N bank
  (1.12085 kg/ha per lb/ac, split half nitrate/half ammonium). Consecutive
  soybean does not stack a second credit (`field.fieldHistory?.at(-1)?.cropId
  !== 'soybean'`).
- **Pathogen/weed pressure:** consecutive soybean raises
  `rotationPathogenPressure` (interval 1 => sameCrop/2 + 0.12 per consecutive
  host, clamped 1) which multiplies quality by `1 - 0.08 * pressure`; the
  credit is still paid, so pressure and credit are independent.
- **Shared bins:** co-located lots with a moisture spread pay
  `binMixingSpoilageShare`.
- **Apiaries:** hives are required (0.25/acre) and light sensitivity is 0.25;
  a bloom insecticide with foraging colonies also applies the 0.88 harvest
  hazard.
- **Buyers:** the programme label travels with the lot identity record and is
  re-gated at sale.

## Missing propagation

`infectionPressure` is stored per stand and consumed only by that field's
harvest/observation path. No caller reads a neighbour field's pressure, so
disease does not spread to adjacent fields (SB-L1). An unharvested soybean
stand also leaves no history row, so it propagates nothing to the next season
(SB-H2).

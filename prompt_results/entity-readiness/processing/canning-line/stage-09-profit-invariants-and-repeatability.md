# Stage 9 — Profit, invariants and repeatability

## Verdict

Source-wired, not runtime-probed. The canning line posts capital, labour and energy through the double-entry ledger, its structure and inventory are included once in `computeNav`, and the state survives the tick invariant hub. Source-derived arithmetic shows a positive gross margin on potato and pumpkin at the published constants. No fixed-seed 365-day run was executed, so profitability and second-season persistence are not runtime claims.

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default opening (10,000,000¢ cash), 365-day horizon. All figures below are **source-derived arithmetic**, not runtime observations.

## Evidence matrix

| Gate | Public tool / action | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Capital | `build_processing_line` | field_work, M/A/E | handler -> `buildProcessingLine` | Structures + lines; `cashCents` reduced | none | `assertValueAddedState` validates lines, sequence, capacity; `computeNav` counts structure | status shows line and resale | structures debit / cash credit 3,200,000¢ | `value-added-processing.ts:785-892`; `scoring.ts:884-894` | source-verified | Source-wired |
| Processing cost | `process_value_added_batch` | field_work, M/A/E | handler -> `processValueAddedBatch` | Consumes raw, mints kg output, charges cash | Night only ages batches | Output lot and batch persist; invariant bounds capacity ledger | status/observation report output kg and value | inventory debit / cash credit (labour+energy+packaging) | `value-added-processing.ts:945-1245` | source-verified | Source-wired |
| Sale | `sell_direct`, `sell_product` | Sell product appears once a line/batch exists | sale handlers | Reduce lot, credit cash | n/a | Sale uses persisted lot and batch; gate blocks spoiled/withdrawn/untraceable | alerts and status show register price | cash/crop-sales at 1,200¢/kg (plus direct channel premium where applicable) | `market-channels.ts:499-1510`; `markets.ts:1372-1435` | source-verified | Source-wired |
| Spoilage | `advanceProcessingNight` | Night job on every farm | Night pass | 60% value write-down on expiry | `labor-system.ts:565` | Batch `spoiled` once; cash unchanged | expiry and pending alerts | losses debit / inventory credit | `value-added-processing.ts:1299-1382`; `observe-alerts.ts:2537-2616` | source-verified | Source-wired (horizon caveat) |
| Invariants | `assertStateInvariants` | every tick; full hub on validate/Night | invariant hub | Throws on corrupt state | `tick.ts#runTick` | Checks lines <= 6, batches <= 24, sequence monotonic, processed kg <= capacity | none | none | `state/invariants.ts:168,256`; `invariants-extra.ts:1030-1117` | source-verified | Pass by inspection |
| Repeatability | second year / second cycle | line state and batches are ordinary persisted fields; no reset found | same path | daily capacity key resets on day change; lines persist | Night pass continues | `batchSequence` and `lineHighWater` retained across pruning | status continues | same ledger rules | `value-added-processing.ts:1225-1240, 1299-1382`; no year-boundary reset found | source-verified | Source-wired, not probed |

## Source-derived canning arithmetic (per full-capacity day)

Constants from `PROCESSING_LINES.canning`: capital 3,200,000¢; capacity 240 kg/day; yield 0.9; labour 14 min/kg at 25¢/min; energy 310¢/kg; register 1,200¢/kg.

| Item | Arithmetic | Value |
|---|---|---|
| Input raw kg | 240 kg | 240 kg |
| Output kg | 240 × 0.9 | 216 kg |
| Processing labour | 240 × 14 × 25¢ | 84,000¢ |
| Processing energy | 240 × 310¢ | 74,400¢ |
| Transformation cost (no packaging) | 84,000 + 74,400 | 158,400¢ |
| Raw potato cost at catalog base (1,200¢/cwt = 26.455¢/kg) | 240 × 26.455 | ≈ 6,349¢ |
| Total daily cost | 158,400 + 6,349 | ≈ 164,749¢ |
| Register revenue | 216 × 1,200 | 259,200¢ |
| Gross margin | 259,200 − 164,749 | ≈ 94,451¢/day |
| Capital payback at full capacity | 3,200,000 / 94,451 | ≈ 34 full days |

Pumpkin (catalog base 4¢/lb ≈ 8.82¢/kg) has a similar or slightly higher gross margin. Sugar beet is not computable through the current path because of F-01. Direct-channel premiums (food-hub 8%, direct-CSA 22%, where certified) can raise the realised price over the register, while direct-local has no premium; `sell_product` is the flat-register route. These are gross-margin calculations only: they exclude field production cost, logistics, taxes, interest, capital opportunity cost and any spoilage, and they assume the raw lot is available at its booked catalog value.

## Invariants and durability

- `assertValueAddedState` rejects more than six lines, more than 24 batches, non-monotonic batch sequence, invalid kinds, invalid year/day/shelf life, non-boolean spoiled and capacity-ledger entries above the line's published capacity.
- `runTick` runs the summary invariant tier on every phase and the full hub on Night/validated ticks.
- `advanceProcessingNight` filters to batches whose output lot still exists, prunes fully sold batches, and writes each notice by stable id, so a repeated Night does not duplicate it.
- No code path resets `extendedSystems.valueAdded` at a year boundary. A second season retains the line and batch state.

## Repeatability

- A second processing cycle is source-wired: the daily capacity key changes with the date, the source lot can be consumed in a second call on a later day, and the batch sequence is monotonic across sold-batch pruning.
- A second season is source-wired because the line structure and inventory are ordinary persisted state. No runtime second-year probe was executed.
- The 365-day shelf life means an ambient canning batch produced in year 0 expires at year 1 day D; spoilage in the first season requires a >=21°C holding structure. This is a horizon property, not a defect.

## Findings

- F-01 (High) blocks the sugar-beet economics.
- F-02 (High) makes the realised grade-dependent price outlet-dependent.
- F-03 (Medium) makes retries spend cash twice.
- The economic result is **positive under source-derived arithmetic**, subject to the F-01/F-02 caveats and not verified by a runtime probe.

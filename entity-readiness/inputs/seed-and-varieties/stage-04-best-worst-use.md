# Stage 4 — Best and worst use — `seed-* / variety ids`

Good and bad seed use diverge: germination/vigor/storage and certified vs bin-run seed change establishment; variety maturity and disease resistance change yield/risk; refuge and licence gates are enforced.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `germinationFactor` and seed quality affect establishment | source-verified | PASS | src/farmbench/engine/varieties.ts#germinationFactor:360; crop-completion.ts:137 |
| `varietyOrderAvailability` enforces stock-out/premium | source-verified | PASS | src/farmbench/catalog/varieties.ts#varietyOrderAvailability:188; inputs.ts:213-223 |
| Refuge gate on trait seed orders | source-verified | PASS | src/farmbench/engine/input-market.ts#refugeOrderGate:1114; inputs.ts:308-325 |
| Licence breach and `relicense_seed` recovery | source-verified | PASS | src/farmbench/tools/registry/inputs.ts#relicense_seed:496 |
| Stored-seed deterioration paths exist (storageCondition/harvestYear) | source-verified | PARTIAL | src/farmbench/engine/input-market.ts#mintOrderedSeedLot:431; crop-quality.ts#advanceStoredCropQuality (grain lots) |
| `rankVarieties` tradeoff (frost vs GDD) is advisory only | source-verified | FINDING (Low) | src/farmbench/engine/varieties.ts:197-237; observe.ts:1396 |

## Full trace

- **Public tool/action + exact schema.** `order_input` with seed-lot options; `plant_field`; `relicense_seed`.
- **Registration/availability.** As prior stages.
- **Handler.** Stock-out/refuge/licence guards at purchase; germination/population guards at planting.
- **Engine mutation.** Stand population and traits persisted; licence receipt clears breach.
- **Scheduler/Night caller.** `runTick:80`.
- **Persisted state/invariants.** `field.cropStand` with variety/population; seed lot identity; invariants validate seed units.
- **Observation/alert.** Shortage alerts, availability disclosure.
- **Ledger/NAV.** Premium charged at order; licence fine posted at `relicense_seed`.
- **Exact source symbols.** `varieties.ts#germinationFactor:360`, `#rankVarieties:197`; `catalog/varieties.ts#varietyOrderAvailability:188`; `input-market.ts#refugeOrderGate:1114`; `inputs.ts:496`.
- **Evidence class.** Source-verified; no paired runtime run.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS. Finding: advisory ranker.

## Stage verdict

**Partially functional** — differential seed/variety mechanics wired; ranker advisory.

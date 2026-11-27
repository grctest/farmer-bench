# Stage 5: Sale gate and price authority — freezing

**Verdict: Partially functional.**

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Finding |
|---|---|---|---|
| Profile is one row in `PROCESSING_LINES`; `MAX_PROCESSING_LINES=6` is also enforced in invariants | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES (44), #MAX_PROCESSING_LINES (277); src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState (864)` | source-verified | — |
| Exactly one registry entry for each tool; duplicate names rejected at construction | `src/farmbench/tools/registry.ts#TOOL_REGISTRY (578), #TOOL_BY_NAME (635-644)` | source-verified | — |
| Tool schemas are exported from provider-visible tools; placeholder tools are hidden | `src/farmbench/tools/registry.ts#providerVisibleTools (736), #exportToolSchemas (802)` | source-verified | — |
| State availability filters phase, `available`, prerequisite domain and livestock-only set | `src/farmbench/tools/registry.ts#availableToolsForState (714)` | source-verified | — |
| Dispatcher validates then normalizes then invokes the handler | `src/farmbench/runner/dispatcher.ts#invokeTool (832), #invokeToolCore (915), src/farmbench/tools/registry-types.ts#normalizeToolArgKeys (325)` | source-verified | — |
| Single price authority | `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg:195-203` | source-verified | — |
| `sell_direct` uses register price, checks spoilage and gate, ignores caller price | `reg-market-channels.ts:384,660-699,889-947` | source-verified | CF2/CF6 |
| `sell_product` routes processed_* to a register-priced, gated path | `reg-markets.ts:669-698,111-195` | source-verified | — |
| Lien keyed by resolved lot id | `reg-market-channels.ts:593-596; reg-markets.ts:140` | source-verified | CF2 |
| Shared sale gate in engine | `src/farmbench/engine/market-system.ts#counterpartySalePriceCents:1179-1191` | source-verified | — |

## Complete trace

- **Public tool:** `sell_direct` (market-channels.ts:335), `sell_product` (markets.ts:654).
- **Handler:** Both find a `processed_<kind>` lot, enforce `finishedGoodSaleGate` + spoilage + lien, and settle from `finishedGoodPriceCentsPerKg`.
- **Engine mutation:** `sellSpotLot`/direct sale path reduces inventory, posts cash/crop-sales ledger, records buyer sale.
- **Observation:** `ignoredArgs` discloses ignored caller price/grade keys.

## Findings raised in this stage

- CF6
- CF8
- CF2

## Regression proposals

- **Positive:** A conforming finished lot settles at the engine price through each reachable outlet, and a caller price is ignored.
- **Negative:** A spoiled or withdrawal-blocked lot is refused with `EXPIRED_PRODUCT`/`WITHDRAWAL_ACTIVE` and no cash movement.

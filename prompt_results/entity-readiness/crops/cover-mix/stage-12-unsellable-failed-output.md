# Stage 12 — Unsellable and failed output (explicit)

**Stage question:** Is it stated and enforced that a terminated/failed cover mix produces no sellable lot, that `CONTRACT_FALLBACK_FACTOR`/`contractSettlementMode` never apply to a null-price crop, and that failure paths reduce the service/N credit rather than mint cash or silently grant the full 5,000¢/ac?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Unsellable stated in bulletin | `observability.ts:1826-1840` (`unsellable:true`, `harvestMeans:'termination_or_grazing'`) | source-verified | confirmed |
| Null-price refusal | `market-sale-paths.ts:596-605` | source-verified | confirmed |
| Contract fallback not applied to null price | `settledLotPriceCents` returns refusal before contract terms; `contractSettlementMode('')` | source-verified | confirmed |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | confirmed |
| N credit scales with biomass (crop path) | `crop-operations.ts:1426-1430` | source-verified | confirmed |
| N credit flat (intercrop path) | `intercropping.ts:72-78`, `:456` | source-verified | **not reduced by biomass** |
| Service credit requires a real cover stand | `crop-operations.ts:1467` | source-verified | confirmed |
| **Hay lot defeats unsellability** | `forage.ts:1109-1141` + `markets.ts:631` | source-verified | **defect** |

## Full trace

Failed/thin cover → `stage:'failed'` or low GDD fraction → biomass fraction low → smaller N credit (crop path) → no service credit unless terminated with a cover stand → invariants. Defect: any bale → hay lot → cash.

## Source-verified specifics

- The service credit is guarded to a cover stand that was not already credited, so a failed termination does not silently grant the full credit on the cropStand path.
- The N credit on the cropStand path is proportional to biomass, so a poor stand earns less.

## Gaps

- The intercrop termination path grants a flat N credit even for a failed/thin cover (CM-BIOMASS-M1).
- The hay path lets a failed cover still be sold as hay if enough biomass exists to bale (CM-HAY-H1).
- No runtime probe.

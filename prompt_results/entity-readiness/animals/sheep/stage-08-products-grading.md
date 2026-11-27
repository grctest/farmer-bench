# Stage 8 — Products and quality grading (wool and lamb)

**Verdict:** Not fully functional. Quantities, prices and the annual shear gate are live, but quality grading is effectively constant: wool is always grade A and lamb grade is not derived from persisted weight/fleece/health by `processorDeliveryAcceptance` as advertised. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Lamb 180¢/lb, wool 113¢/lb catalog prices | `src/farmbench/catalog/data/products/livestock.json:83-93`, `:211-222` | source-verified |
| Wool 3.5 kg/head, annual gate, grade A hardcoded | `src/farmbench/engine/animal-enterprises.ts:23-25`, `:194-235` (grade at `:230`) | source-verified |
| `husbandry_task shear` mints ungraded productUnits via `shearingYield` | `src/farmbench/engine/livestock-husbandry.ts:1399-1409`; `src/farmbench/tools/registry/animal-care.ts:331-346` | source-verified |
| `gradeMultiplier('A')=1`, unknown/null=1 | `src/farmbench/engine/market-sale-paths.ts:22-40`, `:208-212` | source-verified |
| Sale price uses catalog base × lot grade multiplier; caller price rejected | `src/farmbench/tools/livestock/registry-livestock-sales.ts:283-295`, `:400-430`, `:431-441` | source-verified |
| `processorDeliveryAcceptance` gate uses weight/welfare/withdrawal, not fleece grade | `src/farmbench/engine/livestock-processing.ts:623-665` | source-verified |
| Second shear blocked or yields nothing | both paths share `woolLastShearYearIndex` (`animal-enterprises.ts:207`, `animal-care.ts:329`) | source-verified |

## Full trace

- **Public tool / exact schema.** `shear_wool` (domain `livestock`, phase M/A/E, `herdId`/`herd_id`) at `src/farmbench/tools/registry/crop-animal-expansion.ts:333-354`; `husbandry_task task=shear`; `sell_product` (domain `markets`, gated on livestock at `registry.ts:485-495`, registered `registry/markets.ts:540`) with `product`, `qty`/`quantity`, `channel`, `schedulePickup`; `collect` product=wool via `manage_livestock`.
- **Registration / availability.** `shear_wool` has no availability predicate (exposed before flock, rejects `UNKNOWN_HERD`); `sell_product` gated on `hasDomain(state,'livestock')` (`registry.ts:514`).
- **Handler.** `shearWool()` (`animal-enterprises.ts:194`) checks species, annual gate, head >0; converts 3.5 kg/head to lb with `KG_PER_LB=0.45359237`; mints a `wool` lot with `grade:'A'` and value `quantityLb × 113` (`:211-232`). `collectLivestock()` (`registry-livestock.ts:665-1002`) mints a wool lot from `productUnits` with **no** `grade` field (`:951-965`). `sellLivestockProduct()` applies catalog price × lot quality multiplier (`:400-430`).
- **Engine mutation.** annual stamp `woolLastShearYearIndex` (`:214`); heat relief via `shearReliefActive`; inventory lot creation; ledger at collect (`:917-929`).
- **Scheduler/Night caller.** Shear is a synchronous tool action; no work order/capacity binding (see SH-11). Nothing at Night creates wool.
- **Persisted state + invariants.** `herd.woolLastShearYearIndex` (`herd-state.ts:125`), inventory lot with `grade`, `valueCents`. Inventory ids unique (`invariants.ts:813`).
- **Observation / alert.** `get_herd_status` reports product units; observation reports fly season and shearing notices.
- **Ledger / NAV settlement.** Collect posts `inventory`/`livestock_sales` (`registry-livestock.ts:917-929`); sale posts inventory drawdown + cash/receivables via market path; NAV includes inventory lots (`scoring.ts:452-458`).
- **Exact source symbols.** `shearWool` `animal-enterprises.ts:194`; `WOOL_KG_PER_HEAD` `:23`; `WOOL_CENTS_PER_LB` `:24`; `shearingYield` `livestock-husbandry.ts:1399`; `gradeMultiplier` `market-sale-paths.ts:208`; `sellLivestockProduct` `registry-livestock-sales.ts:258`; `processorDeliveryAcceptance` `livestock-processing.ts:623`.
- **Evidence class.** source-verified.

## §3 specific checks

- **Second shear blocked:** source-verified in both paths. Pass.
- **3.5 kg/head grade A:** source-verified (`animal-enterprises.ts:211`, `:230`). Pass for `shear_wool`; `husbandry_task shear` uses `shearingYield` (lb conversion) and leaves the lot ungraded — still prices at multiplier 1, so no cash difference. Partial.
- **Unshorn or strike-afflicted fleece grades lower:** **fails**. Unshorn produces no lot; shorn lot is always A and no strike/health input reaches grade (SH-04, High).
- **`processorDeliveryAcceptance` assigns grades from persisted weight/fleece/health:** it only gates on weight/welfare/quarantine/withdrawal and returns a price multiplier (`livestock-processing.ts:623-665`); it does not assign lamb/wool grades (SH-04).
- **Higher-grade clip/lamb earns more:** the only grade table that pays a premium is `GRADE_MULTIPLIERS` (`market-sale-paths.ts:22-37`); no sheep lot ever receives a non-A grade, so the premium path is unreachable for sheep. Fail (SH-04).

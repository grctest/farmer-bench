# Stage 1 — Identity, service ID and discovery

**Stage verdict:** Partially functional.
**Evidence class:** source-verified (no runtime probe).

## 7-gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `foodSafetyResidueLabToolEntries` (`src/farmbench/tools/registry/food-safety-residue-lab.ts:599`) is spread once into `orderedTools` (`registry.ts:155`). `TOOL_BY_NAME` throws on duplicate names (`registry.ts:948`). Surface tools: `run_residue_test`, `cancel_residue_test`, `clear_honey_residue`, `dispose_residue_failed_lot`, plus reads `get_residue_status` (`quotes.ts:856`) and `get_food_safety_status` (`w3-read-tools.ts:404`). `exportToolSchemas()` emits every `providerVisibleTools()` entry once (`registry.ts:1208`). |
| Reachable | Pass | None of the six tools is in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:1075`) and none has an `available` predicate, so all are visible whenever the phase matches. Lab tools are `phase: 'M/A/E'`; reads are `phase:'*'`. |
| Executed | Pass | `run_residue_test` input schema is closed (`additionalProperties:false`), requires `lotId` + `testKind`, admits `productId` and `sampleId` (`food-safety-residue-lab.ts:195-208`). Validation rejects missing `lotId`/`testKind`, unknown lots (`UNKNOWN_LOT`) and non-residue-tested products (`VALIDATION_ERROR`). Caller `passed`/`result`/`outcome`/`feeCents`/`fineCents` are echoed in `ignoredArgs`, never applied. |
| Effective | Partial | The lab mutates the lot's persisted `residueTestResult` and charges the rule-owned fee; `residueTestRequired` is a static product alias (`food-safety.ts:47`) that a caller cannot opt out of. `testKind` is echoed but not used by the draw (**LAB-M1**). |
| Observable / recoverable | Partial | `get_residue_status` publishes `required`, per-lot risk/fine and the enabling tool `sell_product`. `get_food_safety_status` publishes `residueTestedProducts` and `residueTestFineCents` (`w3-read-tools.ts:480-484`) but not the lab fee (**LAB-M3**). |
| Settled / durable | Pass | Fee posts to `professional_fees`/`cash` and cash is re-read from the ledger (`food-safety-residue-lab.ts:296-316`). Result is on the lot, validated by `assertFoodSafetyState`. |
| Repeatable / economical | Partial | A passed lot replays with `alreadyTested:true` and no second charge; a failed lot replays as a re-screen (LAB-M2). |

## Trace

| Surface | Schema | Registration / availability | Handler | Engine mutation |
|---|---|---|---|---|
| `run_residue_test` | `lotId` (req), `testKind` enum `antibiotic-screen\|foreign-matter` (req), `productId`, `sampleId`; closed | `food-safety-residue-lab.ts:189`; `registry.ts:155`; domain `observe`, phase `M/A/E`, no predicate | `runResidueTest.invoke` (`:209`) | `withPersistedResidueResults` / `withResidueRetestResult` (`food-safety.ts:418,438`), ledger fee and fine |
| `get_residue_status` | `productId` or `lotId` | `quotes.ts:856`; `phase:'*'`, readOnly | `getResidueStatus.invoke` (`:863`) | none (uses `residueTestAcrossLots` + `matchingWithdrawalActive`) |
| `get_food_safety_status` | `herdId` optional | `w3-read-tools.ts:404`; `phase:'*'`, readOnly | `foodSafetyStatusTool.invoke` (`:415`) | none |

Identity rule: `residueTestRequired` is a product-id authority
(`RESIDUE_TESTED_PRODUCTS = eggs, milk, pork, piglet, graded-carcass, meat-chicken, lamb,
cull-cow, beef-calf, spent-hens, honey_extracted` + any `processed_*`, `food-safety.ts:17-51`).
There is no self-certify path: no registered tool writes `lot.residueTestResult` except
`run_residue_test` (via the engine helpers) and the sale-side
`withPersistedResidueResults` in `sellLivestockProduct`.

## Findings

- **LAB-M1** — `testKind` is declarative only.
- **LAB-M3** — lab fee is not discoverable by a read tool.
- **LAB-L2** — the four lab tools are undocumented in the current tool map.
- Positive: no shadow registration was found; duplicate-name construction fails closed.

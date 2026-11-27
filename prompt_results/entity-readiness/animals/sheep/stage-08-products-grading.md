# Stage 8 — Products and quality grading (wool, lamb)

**Verdict: Mostly functional.** Annual shear gate, 3.5 kg/head, health-derived grade and grade multiplier are live. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `WOOL_KG_PER_HEAD = 3.5`, `WOOL_CENTS_PER_LB = 113` | `src/farmbench/engine/animal-enterprises.ts:23-25` | source-verified |
| Annual gate `woolLastShearYearIndex` → `ALREADY_SHEARED` | `animal-enterprises.ts:232-276` (`shearWool:245-247`) | source-verified |
| Grade A/B/C by persisted health (≥85/≥70) | `animal-enterprises.ts:34-42` (`woolGradeForHerd`) | source-verified |
| Grade multiplier applied from state | `animal-enterprises.ts:249-253`; `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` | source-verified |
| Lamb product + cull products per species | `animal-enterprises.ts:128-137` (`CULL_PRODUCT_BY_SPECIES.sheep='lamb'`) | source-verified |
| Processor acceptance gates withdrawal/quarantine/weight/welfare | `src/farmbench/engine/livestock-processing.ts:738-781` | source-verified |

## Full trace

- **Public tool / exact schema.** `shear_livestock`/animal-enterprise tool calls `shearWool`; lamb sale through `sell_livestock`/market tools gated by `livestockSaleGate`.
- **Registration / availability.** Provider-visible livestock/enterprise tools; no caller-supplied grade on the wool lot (grade is computed).
- **Handler / engine mutation.** `shearWool` creates an inventory lot `WOOL-<year>-<herdId>` with `productId:'wool'`, integer lb quantity, `grade`, `valueCents = lb*113*gradeMultiplier`, and sets `woolLastShearYearIndex`.
- **Scheduler/Night caller.** Shear is a synchronous action; no Night caller required.
- **Persisted state + invariants.** Lot and herd year marker persist; invariants bound non-negative quantities.
- **Observation / alert.** `buildObservation` publishes herd fleece/shear state; `animal-enterprises.ts` grade is discoverable.
- **Ledger / NAV settlement.** `shearWool` returns `revenueCents:0` (lot created, cash at sale); inventory value is included in NAV (`scoring.ts`).
- **Exact source symbols.** `shearWool` `animal-enterprises.ts:232`; `woolGradeForHerd` `:34`; `WOOL_KG_PER_HEAD` `:23`; `processorDeliveryAcceptance` `livestock-processing.ts:738`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- **Second shear same year:** `ALREADY_SHEARED` at `:245` — pass.
- **3.5 kg/head grade A:** quantity/grade math live; `gradeMultiplier` from `market-sale-paths.ts`.
- **Unshorn/strike fleece lower grade:** grade is `woolGradeForHerd(health)`; strike/heat affect `healthPct` upstream, so health-mediated downgrade is live. The brief's "fleece state" wording is indirect (SH-05, Low).
- **Caller override:** no grade/price arguments on `shearWool`. Pass.

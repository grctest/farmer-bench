# Stage 5 — Harvest and identity

**Agent goal:** harvest to a clean, identity-preserved lot and pass cleanout / off-type / refuge / stewardship-audit gates so the premium is earned.

**Intended behavior:** `lat.md/crop-operations#Crop operations#Quality grading` and `#Valuation and moisture`; `lat.md/crops#Crops and soil#Crop quality and rotation memory` (`maltingBarleyQuality`); `lat.md/compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation` (cleanout, off-type, refuge, audit); `lat.md/marketing-channels#Marketing channels#Specialty contracts` (`cleanoutComplete`, `offTypeToleranceMet`); `lat.md/crop-operations#Crop operations#Harvest logistics`.

## What works now

- `harvest_field` creates a real inventory lot (`id: 'L-<order.id>'`) via `harvestToInventory` (`src/farmbench/engine/crop-completion.ts:904-929`, `src/farmbench/engine/harvest.ts:332-377`), with grade, moisture, `valueCentsPerUnit`, and a `harvestReport` carrying `proteinPct` for barley (`:945-947`). Probe: `plant_field` produced a bound/queued work order; the harvest path is the same shared, working engine path used by the scripted driver.
- `maltingBarleyQuality` implements the published 9–12.5% protein, ≤13.5% moisture, ≥95% germination band and returns `grade:'malting'|'feed'` plus a `valueFactor` (`src/farmbench/engine/crop-quality.ts:653-691`). The resulting grade is stored on the lot and **now changes sale cash** (v1 stage5 F8 fixed).
- Helper functions and constants exist: `cleanoutComplete`, `offTypeToleranceMet` with `OFF_TYPE_TOLERANCE_PCT = 0.02`, `refugeComplianceMet` with `REFUGE_REQUIRED_PCT = 0.2`, `stewardshipAudit` with `SAVED_TRAIT_SEED_FINE_CENTS = 50_000` (`src/farmbench/engine/specialty-contracts.ts:49-204`).
- The harvest-logistics seam (`assignGrainCart`, `bookCustomCrew`, `setStrawFate`) is exposed through `manage_harvest` (`src/farmbench/tools/registry/harvest-logistics.ts`), useful for a segregated harvest.

## What is broken or missing now

1. **The identity gates still do not gate anything (probe).** In `settle_specialty_contract`, `cleanoutMet = cleanoutComplete(cleanoutHoursLogged, cleanoutHoursRequired)` and `offTypeMet = offTypeToleranceMet(offTypePct)` are computed from **caller-supplied arguments** and only echoed in `data` (`src/farmbench/tools/registry/markets-specialty.ts:258-264,349-361,376-386`). Probe: `cleanoutHoursLogged:0, cleanoutHoursRequired:10, offTypePct:5` → `cleanoutMet:false, offTypeMet:false`, `code:'OK'`, cash +600,000c. There is no refusal, downgrade, or retained failure record. **Fix:** refuse or price down settlement when a persisted gate fails; source both values from field/machine/lot state.
2. **Stewardship audit is still never run.** `stewardshipAudit` is referenced only by public barrels (grep: `src/farmbench/public/engine.ts:848`, `engine-finance.ts:253`); no tool calls it. Probe: `savedTraitSeed:true` returned `PLANTING_BLOCKED` with no fine. **Fix:** call it at settlement and planting, post `SAVED_TRAIT_SEED_FINE_CENTS`, and store the audit result on the programme seam.
3. **Refuge compliance is an order-time attestation only.** `seedOrderRefugeCheck` reports but does not persist planted refuge acres (`src/farmbench/engine/input-market.ts:287-304`); nothing re-checks at harvest/settlement. **Fix:** persist refuge acres on the field at planting and check `refugeComplianceMet` at settlement.
4. **Isolation is still unimplemented at runtime.** `isolationDistanceMet` is exported but never called (`src/farmbench/engine/specialty-contracts.ts:74-86`, public barrels only); there is no field record of isolation distance and no tool to set one. **Fix:** add `file_specialty_document`/`set_field_isolation` and enforce at settlement.
5. **Off-type sampling is fabricated by the caller.** `offTypePct` is a number the agent supplies; there is no seeded sampler or lab latency (v1 stage5 F5). A rational agent passes `0`. **Fix:** add a seeded `sample_lot` action that stores the measured off-type percentage on the lot.
6. **Missing contract/programme linkage on the lot.** Work-order `effectData.contractId` is unused outside validation and the harvested lot carries no `contractId`/`programmeId` (`src/farmbench/engine/crop-completion.ts:904-929`). **Fix:** stamp `contractId`/`programmeId` at planting/harvest and require it at specialty settlement.
7. **Critical prerequisite: cleaning the sprayer crashes the dispatcher (stage 4 F-01).** Any agent that performs the documented cleanout step before harvest loses the run (`src/farmbench/engine/sprayer-hygiene.ts:293-303`; probe).

**Next:** [stage 6 — settlement](stage-6-settlement.md).

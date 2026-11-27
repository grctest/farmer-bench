# Stage 3 — Refuge

## Stage verdict: Not functional

The refuge gate exists in code but cannot fire in shipped play: no `SPECIALTY_PROGRAMME_TERMS` document contains `refuge_record`, so `refugeRequirementForSeedProduct` always returns no requirement.

## Scope

Trace order-time `refugeAcres`/`refugeTotalAcres` validation and the planting-side refuge gate; verify persisted evidence, required share, shortfall codes and recovery.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `order_input` inputs `*`; `get_specialty_terms` read publishes `requiredRefugePct` | source-verified |
| Provider schema/fallback/aliases | `refuge`, `refugeAcres`/`refuge_acres`, `refugeTotalAcres`/`refuge_total_acres`, `totalAcres` admitted | source-verified |
| Dispatcher validation | inputs.ts:176-200 rejects `refugeTotal <= 0` and `refugeAcres` outside `[0,total]` with `VALIDATION_ERROR` | source-verified |
| Handler | `refugeOrderGate(state, productId, attested)` called at inputs.ts:202-217 and again in `placeInputOrder` (input-market.ts:527-544) | source-verified |
| Engine mutation | `refugeOrderGate` reads `refugeRequirementForSeedProduct`, which scans signed contracts whose programme documents match `/refuge/i` (input-market.ts:1017-1061); no such document exists in `SPECIALTY_PROGRAMME_TERMS` (specialty-contracts.ts:584-700) | source-verified |
| Persisted evidence | `persistedRefugeAcres` reads `specialtyIdentity` on lots, scheduled items and fields (input-market.ts:1064-1101) | source-verified |
| Planting-side gate | none: `requireSeedInventoryForPlantOrder` checks inventory only, not refuge share | source-verified |
| Observation | `refugeTerms` published with required share and enabling tool (market-input-read.ts:22-25) | source-verified |
| Ledger/NAV/scoring | no refuge-specific settlement gate in current specialty settlement (specialty-contracts.ts:794-802 only checks when `refuge_record` already present) | source-verified |

## Positive path

With a signed contract carrying a `refuge_record` document, `refugeOrderGate` returns `REFUGE_SHORTFALL` below 20% and compliant orders pass; `relicense_seed` and saved trait seed have explicit recovery/fine paths.

## Negative/guard path

Caller-supplied compliant acres can pass the arithmetic check without any planted refuge because the requirement never activates; zero/total bounds are validated.

## Findings

- **SS-03 (High):** add `'refuge_record'` to an insect-protected/trait seed programme in `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` so `refugeRequirementForSeedProduct` can fire, and fail closed at settlement when persisted refuge is absent.
- **SS-05 (Medium):** no planting-side verification of actual refuge acres; fix by calling `refugeComplianceMet` from `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` against field `specialtyIdentity.refugeAcres` and returning `REFUGE_SHORTFALL` with `enablingTool:'order_input'`.

Source label: source-verified throughout. No runtime probe was run.

# Stage 3 — Seed and refuge

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

order_input (M/A/E) with catalogue seed, variety/seed-lot options, refugeAcres/refugeTotalAcres; refugeOrderGate, next-morning delivery, saved-trait licensing and relicense_seed (M/A/E) recovery.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | inputs domain, order_input M/A/E, relicense_seed M/A/E | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#order_input` | refuge aliases, variety, traitLicensed, seedLot options admitted | source-verified |
| Dispatcher validation | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | no required alternatives on order_input; generated broad validation schema | source-verified |
| Handler | `src/farmbench/tools/registry/inputs.ts#order_input` | validates refuge band and calls refugeOrderGate with caller attestation | source-verified |
| Engine mutation | `src/farmbench/engine/input-market.ts#placeInputOrder` | posts prepaid expense, mints seed lot and schedules delivery | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/input-market.ts#deliverDueInputOrders` | promises only; generally delivered the next morning, then requireSeedInventoryForPlantOrder gates planting | source-verified |
| Persisted state / invariants | `src/farmbench/engine/input-market.ts#mintOrderedSeedLot` | specialtyIdentity.approvedSkuId/refuge persisted on scheduled lot | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | pendingInputs lists paid-but-undelivered orders with due day | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | prepaid_expenses debit / cash credit at ordering | source-verified |

## Positive path

Ordering an approved seed SKU with conforming refuge persists a seed lot with approvedSkuId and refuge identity; delivery makes inventory available for a plant order pinned by seedLotId.

## Negative / guard path

REFUGE_REQUIRED/SHORTFALL for missing or short refuge, VALIDATION_ERROR for acres above total, INSUFFICIENT_FUNDS/COD_REQUIRED for cash gates; unlicensed saved trait seed is blocked at activation with a fine unless relicense_seed was called.

## Exact citations

- `src/farmbench/engine/input-market.ts#refugeOrderGate`
- `src/farmbench/engine/input-market.ts#placeInputOrder`
- `src/farmbench/tools/registry/inputs.ts#relicense_seed`
- `src/farmbench/engine/input-market.ts#relicenseSeedLot`
- `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V25-02 | High | caller attestation overrides persisted refuge. |
| V25-05 | Medium | relicense_seed is costless. |

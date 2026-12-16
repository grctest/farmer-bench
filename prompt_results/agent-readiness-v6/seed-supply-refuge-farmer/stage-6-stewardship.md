# Stage 6 — Stewardship

Verdict: **partially functional**
Evidence: source-verified; no runtime probe.

## Question
Do `savedSeed`, `traitLicensed`, `germTested`, named seed lots, `relicense_seed`, planting refusal/fine and stewardship settlement form a live loop?

## Trace

| Element | Value |
|---|---|
| Public tools | `order_input` (seed-lot options), `relicense_seed` (inputs, order 51.15), `plant_field`, specialty sale |
| Registration | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `src/farmbench/tools/registry-work-order-activation.ts` |
| Engine | `src/farmbench/engine/input-market.ts#mintOrderedSeedLot`, `#relicenseSeedLot`; `src/farmbench/engine/specialty-contracts.ts#stewardshipAudit`, `#postStewardshipFine`, `#SAVED_TRAIT_SEED_FINE_CENTS` (50,000) |
| Saved-seed pricing | `SAVED_SEED_PRICE_SHARE` 0.3 of dealer list; saved lots default untested (germination 75, vigor 0.8, purity 0.95, ambient storage) and `traitLicensed: false` |
| Certified seed | dealer lots default tested (92/0.92/0.99, climate-controlled) and `traitLicensed: true` |
| Germination test | `germTested: true` (or any non-saved lot) stamps `germTestYearIndex`/`germTestDay`; otherwise the lot carries no test stamp |
| Relicense path | `relicense_seed` requires a `seed_receipt:<lotId>` on `programsState.applications`, checks cash against `stewardshipAudit(true).fineCents`, posts the fine, returns `traitLicensed: true`; missing receipt → `LICENCE_REQUIRED` with `enablingTool: order_input`; short cash → `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` |
| Planting refusal/fine | `src/farmbench/tools/registry-work-order-activation.ts` line 657 posts the stewardship fine through `postStewardshipFine(state, clock, true)` when the bound seed is trait-unlicensed; the specialty sale path (`markets-specialty.ts:304`) checks `stewardshipAuditPassed` |
| Persisted state | `SeedLotState` on inventory and scheduled deliveries; `specialtyIdentity.stewardshipAuditPassed`; ledger fines |
| Observation/alert | `SEED_REFUGE_SHORTFALL`, licence-breach sale refusal |
| Ledger/NAV | fine debits cash; seed lot inventory value is the prepaid order cost |
| Invariant | `src/farmbench/engine/state/invariants-foundation.ts#assertInventorySeams` |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass for saved-seed quality and trait licence; Observable pass; Settled pass (fine posts once through the activation path); Repeatable pass.

## Gap
The refuge half of stewardship (share evidence) is unreachable because the requirement never activates (see [stage-3-refuge.md](stage-3-refuge.md)).

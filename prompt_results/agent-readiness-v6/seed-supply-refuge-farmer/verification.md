# Verification

## Evidence basis
- Ruleset: `realism_v1` (the only ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Horizon: 365-day crop year, 1,460 ticks (`src/farmbench/core/calendar.ts`).
- Seed: documented `--seed 1` (no run executed).
- Opening scenario: default opening.
- Runtime probing: **none**. No dispatcher probe was authorized, so no claim here is `runtime-probed`.

## What was checked
- Registry/dispatch: `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (`order_input` 51, `cancel_input_order` 51.2, `relicense_seed` 51.15, `mix_tmr` 51.1); `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`get_input_market` at `markets.ts:2026`).
- Engine: `src/farmbench/engine/input-market.ts` read in full for pricing, fills, caps, deposit, seed lots, refuge, delivery and observation.
- Refuge: `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` documents arrays read; no refuge record.
- Callers: `supplierOrderFill`, `supplierQuotedUnitPriceCents`, `bulkDiscountCents`, `macroCouplingReadout`, `refugeOrderGate`, `seedOrderRefugeCheck`, `stewardshipAudit`, `postStewardshipFine` searched across `src/` and `tests/`.
- Night/finance: `src/farmbench/engine/finance/obligations-night.ts` read for `PAYABLE_SCHEDULED_KINDS` and `upcomingObligationItems`.

## Evidence classes
- **source-verified:** all stage claims and findings (except as noted).
- **committed-artifact:** the unit test `tests/unit/engine/input-macro-stockout.test.ts` pins `supplierOrderFill` but is not a live caller.
- **historical:** the dated prior audit's finding ids (M-64-x, SS-xx, IB-xx, F-xx) quoted from the prompt.
- **runtime-probed:** none.

## Limits
- No full test suite and no check chain were run (per instructions).
- No live model provider and no dispatcher probe.
- Economic viability cannot be concluded from source; the loop was assessed technically only.
- `web-client.md`/operator dashboard docs were treated as out of scope frontend for this agent-tool audit.

# Stage 5 — Stewardship

## Intended behavior

`lat.md/compliance-trade#Specialty contracts and identity preservation` says `refugeComplianceMet` enforces the `REFUGE_REQUIRED_PCT` refuge share, `cleanoutHoursRequired` books cleanout time, and `stewardshipAudit` blocks saved trait seed. `lat.md/machinery-labor#Inputs and upkeep` adds the order-side `seedOrderRefugeCheck`. The persona orders seed with refuge compliance and plants matched genetics without saved-trait violations.

## What works now

- Saved-trait seed is a hard, priced block. Probe: `order_input` with `savedSeed: true, traitLicensed: false, germTested: true` minted lot `L-PO-000002` with `traitLicensed: false`, `certified: false`, `germinationPct 75`, `specialtyIdentity.stewardshipAuditPassed: false`. Planting that lot returned `LICENSE_REQUIRED`, `fineCents: 50000`, "saving patented trait seed is a licence breach" (`src/farmbench/tools/registry-work-order-planting.ts:408-418`; audit defined at `src/farmbench/engine/specialty-contracts.ts:201-221`).
- The same block exists at work-order activation (`src/farmbench/tools/registry-work-order-activation.ts:320-350`), so a proposed order cannot be activated around it.
- Recovery is real: `relicense_seed` flips `traitLicensed` to true on the named inventory lot (`src/farmbench/tools/registry/inputs.ts:324-360`, `src/farmbench/engine/input-market.ts#relicenseSeedLot`).
- `stewardshipAudit` and `cleanoutHoursRequired` are on the live specialty-sale path (`src/farmbench/tools/registry/markets-specialty.ts:245-272`), so a saved-trait lot is downgraded at settlement too. `cleanoutHoursRequired(equipment, bins) = 2 × equipment + 1 × bins` (`src/farmbench/engine/specialty-contracts.ts:72-83`).

## What is broken / missing now

1. **V-06 (High): refuge share is not a stewardship gate.** The order-side check posts `SEED_REFUGE_SHORTFALL` and claims a planting-side block (`src/farmbench/engine/input-market.ts:792-813`), but no such block exists in the planting tool, activation, or crop-completion (grep-verified). Probe: the shortfall order planted normally. The 20% rule (`src/farmbench/engine/specialty-contracts.ts:224-242`) is therefore only a documentation obligation — exactly the opposite of what the persona's compliance edge is supposed to buy.
2. **V-09 (Low): the saved-seed rejection does not name the recovery tool.** The `LICENSE_REQUIRED` data is `{ seedLotId, fineCents, reason }` with no `enablingTool: 'relicense_seed'`, unlike other domain rejections that carry enabling tools (`lat.md/tool-domains#Work-order tools`). An agent must discover `relicense_seed` separately.
3. Cleanout hours are a specialty-*sale* gate, not a variety/planting gate. For the persona's normal row-crop planting there is no cleanout action to book, so the documented "cleanout hours" obligation has no bearing on selecting or planting a variety.

## Exact fixes

- Carry refuge acres from the seed order into the plant work-order effect and refuse activation/planting below `REFUGE_REQUIRED_PCT`; return `REFUGE_SHORTFALL` with `enablingTool: 'order_input'` (closes V-06).
- Add `enablingTool: 'relicense_seed'` to the `LICENSE_REQUIRED` response data in `src/farmbench/tools/registry-work-order-planting.ts:410-418` and `src/farmbench/tools/registry-work-order-activation.ts:341-350` (closes V-09).
- If cleanout is meant to apply to varietal changeover (not only IP lots), expose a `manage_sprayer clean`-style action for planter changeover and feed its hours into `cleanoutHoursRequired` at planting; otherwise document it as specialty-contract-only in `lat.md/compliance-trade`.

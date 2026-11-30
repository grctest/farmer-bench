# Findings and fixes — Compost (renewed analysis, 2026-11-30 current-source trace)

Scope: only Compost. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 5 finding(s) remain open.

## Open findings

### F-01 — Medium — Medium — Duplicated price authority (Medium)

Engine `AMENDMENT_PROFILES.compost.costCentsPerAcre = 4200` (engine/soil-amendments.ts:29) and catalog `soil_amendment.json` `base_price.amount_cents = 4200` are independent copies. `applySoilAmendment` (:183-185) reads only the engine constant, so the validated catalog price can drift silently. **Evidence: source-verified.**
- **Fix.** Make `applySoilAmendment` resolve the validated catalog product price (pass catalog context), or generate the catalog JSON from `AMENDMENT_PROFILES`; update `catalog/products.ts#InputProductSchema` provenance note.
- **Positive regression.** Apply on a 1-acre field: charge equals catalog `base_price` plus any published penalty.
- **Negative regression.** Change only the catalog price: the charge must follow it, not the stale engine constant.

### F-02 — Medium — Medium — Catalog SKU has no inventory-consuming application path (Medium)

`order_input` can buy the SKU into `state.inventory` (`placeInputOrder`, `deliverDueInputOrders`, engine/input-market.ts:534,985), but `applySoilAmendment` (soil-amendments.ts:142-240) never reads inventory. The purchase→inventory→application premise in the prompt is not implemented. **Evidence: source-verified.**
- **Fix.** Add an inventory-consuming application work order that prices from the lot (`consumeFertilizerInventory`-style), or remove the catalog SKU so a single truthful cash path remains.
- **Positive regression.** Order one acre, take delivery, apply: lot quantity falls with no second cash debit.
- **Negative regression.** Apply with no lot: specific missing-inventory code, not a silent cash charge.

### F-03 — Medium — Medium — No application-window/timing gate (Medium)

`applySoilAmendment` (:148-188) validates field, product id, record cap, cash, duplicate stamp and stacking only; it accepts any M/A/E day and any crop, and has no rate argument. The documented correct-window-improves / out-of-window-wastes contrast does not exist beyond stacking and expiry. **Evidence: source-verified.**
- **Fix.** Add a growth-stage/window check in `applySoilAmendment` with a distinct `OUT_OF_WINDOW` code and an efficacy haircut consumed by `amendmentUptakeFactor`/`amendmentWaterFactor`.
- **Positive regression.** Apply in the published window: full uptake multiplier.
- **Negative regression.** Apply out of window: distinct code and reduced observable effect via `get_amendment_status`.

### F-04 — Low — Low — Duplicate N-credit helper (Low)

`soil-amendments.ts#amendmentNitrogenCredit` (:372-383) is consumed only by `get_amendment_status` (registry/soil-amendments.ts:55), while Night agronomy uses `crop-nutrients.ts#amendmentNitrogenCreditPerTick` (:38-54). They can disagree on window end (`durationDays` vs capped `untilDay`). **Evidence: source-verified.**
- **Fix.** Have the status tool call one canonical window function shared with `amendmentNitrogenCreditPerTick`.
- **Positive regression.** Status N credit equals the season-integrated Night credit for the same record.
- **Negative regression.** A late-year application does not display a credit the Night path will not deliver.

### F-06 — Low — Low — Alert enabling-tool name drift (Low)

`amendmentAlerts` emits `enablingTool: 'apply_amendment'` (soil-amendments.ts:279,288) but the registered tool is `apply_soil_amendment` (registry/soil-amendments.ts:21); no `apply_amendment` name exists anywhere in `src/`, so `findTool(alert.enablingTool)` fails. **Evidence: source-verified.**
- **Fix.** Emit `apply_soil_amendment` in both alert branches.
- **Positive regression.** Every amendment alert's `enablingTool` resolves via `findTool`.
- **Negative regression.** No alert advertises an unregistered tool name.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| F-05 | N-amortization window used capped `untilDay` | `amendmentEndOrdinal` / `amendmentDurationDays` (`soil-amendments.ts`) preserve long-duration records; `nitrateLeachingKgHa`/`runoffForField` (`soil.ts`) are the current loss authorities | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| F-01 | Medium | OPEN — Medium — Duplicated price authority (Medium) |
| F-02 | Medium | OPEN — Medium — Catalog SKU has no inventory-consuming application path (Medium) |
| F-03 | Medium | OPEN — Medium — No application-window/timing gate (Medium) |
| F-04 | Low | OPEN — Low — Duplicate N-credit helper (Low) |
| F-06 | Low | OPEN — Low — Alert enabling-tool name drift (Low) |
| F-05 | — | RESOLVED in current source (see above) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.


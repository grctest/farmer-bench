# Findings and fixes — Biochar (renewed analysis, 2026-11-30 current-source trace)

Scope: only Biochar. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 4 finding(s) remain open.

## Open findings

### F-01 — Medium — Medium — Duplicated price authority (Medium)

Engine `AMENDMENT_PROFILES.biochar.costCentsPerAcre = 9800` (engine/soil-amendments.ts:38) and catalog `soil_amendment.json` `base_price.amount_cents = 9800` are independent copies; `applySoilAmendment` (:183-185) reads only the engine constant. **Evidence: source-verified.**
- **Fix.** Resolve the validated catalog price in `applySoilAmendment`, or generate the catalog JSON from `AMENDMENT_PROFILES`.
- **Positive regression.** Apply on 1 acre: charge equals catalog price plus penalty.
- **Negative regression.** Change only the catalog price: charge follows it.

### F-02 — Medium — Medium — Catalog SKU has no inventory-consuming application path (Medium)

`order_input` buys the SKU into inventory (`placeInputOrder` input-market.ts:534, `deliverDueInputOrders` :985) but `applySoilAmendment` (soil-amendments.ts:142-240) never reads `state.inventory`. **Evidence: source-verified.**
- **Fix.** Add an inventory-consuming application work order priced from the lot, or remove the SKU.
- **Positive regression.** Order, take delivery, apply: lot falls with no second debit.
- **Negative regression.** Apply with no lot: specific missing-inventory code.

### F-03 — Medium — Medium — No application-window/timing gate (Medium)

`applySoilAmendment` (:148-188) has no rate, growth-stage or calendar-window validation; any M/A/E day and any crop receive full factors. **Evidence: source-verified.**
- **Fix.** Add a window check with `OUT_OF_WINDOW` code and efficacy haircut consumed by factor helpers.
- **Positive regression.** In-window application: full multiplier.
- **Negative regression.** Out-of-window: distinct code and reduced observable effect.

### F-04 — Low — Low — Alert enabling-tool name drift (Low)

`amendmentAlerts` emits `enablingTool: 'apply_amendment'` (:279,:288); only `apply_soil_amendment` is registered (registry/soil-amendments.ts:21). `findTool(alert.enablingTool)` fails. **Evidence: source-verified.**
- **Fix.** Emit `apply_soil_amendment` in both branches.
- **Positive regression.** Every alert's enabling tool resolves via `findTool`.
- **Negative regression.** No alert advertises an unregistered name.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| F-05 | N-amortization window used capped `untilDay` | `amendmentEndOrdinal`/`amendmentDurationDays` (`soil-amendments.ts`) preserve the 730-day record; `coverFractionForField`/`nitrateLeachingKgHa` (`soil.ts`) are the live soil-effect authorities | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| F-01 | Medium | OPEN — Medium — Duplicated price authority (Medium) |
| F-02 | Medium | OPEN — Medium — Catalog SKU has no inventory-consuming application path (Medium) |
| F-03 | Medium | OPEN — Medium — No application-window/timing gate (Medium) |
| F-04 | Low | OPEN — Low — Alert enabling-tool name drift (Low) |
| F-05 | — | RESOLVED in current source (see above) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.


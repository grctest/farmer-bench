# Stage 1 — Orientation

Does `buildObservation` surface herd animals, cull eligibility and any cull price before a sale?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Cull price/eligibility in observation | `observe-views.ts` sales slice `culls` (1040-1072) | source-verified | Partial |
| Cull class derivation | `livestock-cohorts.ts#cullClassForHerd` (~1680-1700) | source-verified | Works |
| Enabling tool named | `enablingTool: 'manage_livestock action:sell'` (observe-views.ts:1070) | source-verified | Works |
| Herd status readout | `get_herd_status` via `care.ts#careStatus` | source-verified (lat.md/livestock.md:15) | Works |
| Settlement-accurate quote | `cullQuoteForHerd` (registry-livestock.ts:2539) not used by observation | source-verified | Broken (mismatch) |

## Trace

The observation builds a `culls` slice only for herds whose `cullClassForHerd` result is not `prime` (observe-views.ts:1040-1044). For each it recomputes `defaultCullPriceCentsPerHead` and `cullPriceCurve` and publishes `readQuoteCentsPerHead` (1047-1069), pointing at `manage_livestock action:sell`.

## Agent view

- **Works:** an eligible cull (open cow, spent hen, aged sow, lame ewe) is visible with a class, months-late and a price, plus the enabling tool.
- **Broken:** a herd that is `prime` is omitted entirely even though `sellLivestock` will sell it; and `readQuoteCentsPerHead` omits the catalog floor, procedure multiplier, welfare multiplier and auction commission that settlement applies (compare registry-livestock.ts:2740-2745, 2862-2867). The number shown is not the number paid.
- **Fix:** surface every saleable herd (or add a separate "saleable" slice) and compute the displayed quote from the same `cullQuoteForHerd` used by settlement, disclosing commission/welfare separately.

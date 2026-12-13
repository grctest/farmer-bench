# Stage 3 - Feedstock: does manure move into the digester, and does herd size change output?

## Intended

The digestate narrative implies manure goes in and digestate comes out; herd size should change output.

## Source

- `buildDigester` reads only `state.livestock` head (`diversified-enterprises.ts:1082`); it consumes no manure.
- `settleBiogasRevenue` (`:1214-1335`) derives `digestateKg = max(1, head * DIGESTATE_KG_PER_HEAD_PER_SEASON)` (`DIGESTATE_KG_PER_HEAD_PER_SEASON = 10`, `:291`) from herd head, mints a `digestate` lot (`DIGESTATE-<id>-<year>`), and posts inventory/other income plus fertilizer/cash cost. It never touches the manure pool.
- No reference to `manure` exists in `diversified-enterprises.ts` beyond the comment at `:298`. Manure storage (`manure-storage.ts`) and field application (`manure-application.ts`) are independent authorities with no digester link.

## Assessment

Broken as a feedstock model (F1, medium): manure is not moved into the digester in state. The same manure remains fully available for field application (which converts it to soil nutrients) while the digester mints digestate from head count alone - a double count of the nutrient stream. Herd size does change digestate quantity (and therefore cost), but the biogas cash leg is flat (`BIOGAS_REVENUE_IS_FLAT`, `:301`).

Fix: debit the herd manure pool (or stored manure) at settlement through `removeManureFromPool`/`drawManureFromStorage` and scale `digestateKg` from the actual feedstock mass; if the flat contract is intentional, keep it but make the digestate mass feedstock-derived.

Runtime: not re-probed.

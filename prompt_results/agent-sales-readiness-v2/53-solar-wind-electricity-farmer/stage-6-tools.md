# Stage 6 - Tools

Question: call `diversificationToolEntries` entries through the dispatcher; confirm a caller-supplied price is rejected and the engine-derived quote is used.

## What works

- `diversificationToolEntries` (`src/farmbench/tools/registry/diversification.ts:152+`) exposes the whole energy loop: `convert_field_to_energy` (190-260), `settle_energy_contracts` (261-300), `sell_power_export`/`settle_power_export` (301-324), `get_enterprise_status` (424-560) and `retire_enterprise` (642-720), all registered in the tool registry.
- No energy tool accepts a price or quantity: `settle_energy_contracts` takes no economic arguments at all (`invoke: (state) => ...`), and `convert_field_to_energy` accepts only `technology`, `fieldId`, a bounded `acres` (clamped to the field by `energyConversionQuote`) and `dry_run`. A caller price is therefore rejected by omission - it cannot enter the settlement.
- Power export is state-metered and lien-gated (`powerExportLienBlock`, `diversification.ts:85-130`), with `settlePowerExport` requiring a live grid.
- Conversion requires a hand-written input schema because the generated schema lacked `technology` (`diversification.ts:198-230`) - a real wiring fix, not a stub.

## What is broken or missing

- The `settle_energy_contracts` tool ignores all arguments, including a caller `day`; combined with FB-53-01 the settlement is not tied to a date.
- `retire_enterprise` takes only an enterprise target, not a site id (FB-53-02).

## Fix

See FB-53-01 and FB-53-02.

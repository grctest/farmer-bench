# Stage 7 - Tools and price: dispatcher entries and caller-supplied prices

## Intended

Every digester action should be a registered tool, and a caller-supplied price should be refused in favour of the engine quote.

## Source

`diversificationToolEntries` (`tools/registry/diversification.ts`) registers:

- `build_digester` order 133 (`:325`)
- `settle_biogas_revenue` order 134 (`:350`)
- `apply_digestate` order 135 (`:384`)
- `get_enterprise_status` order 136 (`:424`)
- `retire_enterprise` order 137 (`:641`)
- `settle_energy_contracts` order 132, `sell_power_export` 132.4, `settle_power_export` 132.5

All are reachable through the same registry; phases are `M/A/E` for the mutating tools and `*` for status.

Price handling: none of the digester tools declares a price argument. `build_digester` and `settle_biogas_revenue` ignore `args` entirely; `apply_digestate` reads only field id. A caller-supplied `priceCents` is therefore silently ignored, with no `VALIDATION_ERROR` and no `ignoredArgs` echo (contrast `sell_power_export`, which at least reports ignored args).

## Assessment

Tools are exposed and reachable. The price gap is F4 (low): no caller value can move the payment (good), but the silent ignore is weaker than the codebase's own `REJECTED_PRICE_ARG_KEYS` convention (`input-schema-fallbacks.ts:770`). Fix: declare closed schemas for these tools (or reject unknown price keys) so an agent gets a validation error instead of a false sense that its price was accepted.

Runtime: not re-probed.

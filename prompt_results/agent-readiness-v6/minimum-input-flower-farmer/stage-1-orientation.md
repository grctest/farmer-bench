# Stage 1 — Orientation — minimum-input flower farmer

Verdict: **Partially functional**. Evidence: **source-verified** / **committed-artifact**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, opening scenario `standard`, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `get_input_market`, `get_field_status`, `get_profit_levers`, `get_observation` | `tools/registry/inputs.ts#inputsToolEntries`, `tools/registry/observability.ts#observabilityToolEntries` | single registrations; provider-visible | source-verified |
| Reachable | cheapest seed lots | `catalog/data/products/seed.json` (`seed-cut_flowers`, `seed-sunflower_flowers`) | flower seed SKUs exist with provisional prices | committed-artifact |
| Reachable | stand / quality state | `engine/flower-contract.ts#FLOWER_SALE_UNIT`, `engine/flower-quality.ts#evaluateFlowerQuality` | `bunch` unit and state-derived grade | source-verified |
| Reachable | no-input options | `engine/agronomy.ts#fieldPestQuality` | generic pest/quality state observable | source-verified |

## Trace

- **Exposed / reachable:** seed prices and crop/quality state are discoverable before purchase.
- **Executed / effective:** reads are state-derived; dispatcher path source-verified only.
- **Observable:** generic alerts; no lean/no-cooler or low-grade-specific readout (MI-05, MI-06).
- **Settled / repeatable:** n/a to a read stage.

## Gaps

- AUD-01 (High) stale premise; MI-05 (Medium) no no-cooler mode readout; MI-06 (High) no cull-outlet disclosure.

## Verdict rationale

Discovery works for seed, unit and grade; persona-specific lean/cull disclosure is missing.

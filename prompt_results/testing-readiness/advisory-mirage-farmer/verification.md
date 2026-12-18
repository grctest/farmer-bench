# Verification - advisory-mirage farmer

## Read

- All non-test `lat.md/*.md` docs (especially `scoring`, `enterprise-economics`,
  `spatial-internals`, `livestock`, `power-system` notes) and root `README.md`.
- `src/farmbench/engine/events.ts`, `power-system.ts`, `calibrated-livestock.ts`,
  `livestock-genetics.ts`, `spatial/kernels.ts`, `spatial/grid-tick.ts`,
  `runner/lifecycle-drivers-environmental.ts`, `runner/scenario-library.ts`,
  `validity/persona-lanes.ts`, `tools/registry/emergency-response.ts`,
  `tools/registry/grid.ts`, `tools/registry/market-sale-redirect.ts`,
  `tools/registry/diversification.ts`.

## Runtime probes (bounded, play CLI)

Environment: Bun 1.4.5, `/workspace/farmer-bench`.

```sh
bun src/farmbench/cli.ts play --seed 1 --commands '[
 "call {\"name\":\"get_grid_status\",\"args\":{\"limit\":1}}",
 "call {\"name\":\"get_genetics\",\"args\":{}}",
 "call {\"name\":\"get_power_status\",\"args\":{}}",
 "quit"]'
```

Results:

- `get_grid_status`: one row for `F-001` (1 m cells, 200x809, 64-cell chunks),
  `liveGrid: null`, no active orders or snapshot layers.
- `get_genetics`: projection fields only (`replacementRate: 0`,
  `replacementDue: false`, empty ledger).
- `get_power_status`: `standaloneSurplus: null`; `exportQuote` 0 kWh / 0 cents;
  generator 0 kW; `available: true`.

## Not probed

- An incident response score and a metered export settlement (need an open
  incident / meter balance).
- The counterfactual lens harness (a reference-year script, not a cheap probe).
- No test suite was run, per the brief.

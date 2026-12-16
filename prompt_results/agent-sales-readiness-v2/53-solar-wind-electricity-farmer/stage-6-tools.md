# Stage 6 - Tools

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (148): `convert_field_to_energy` (131), `settle_energy_contracts` (132), `sell_power_export` (132.4), `settle_power_export` (132.5), `retire_enterprise` (644).

## What works

All the energy verbs are registered in the `markets` domain and reachable through the dispatcher. Caller price and quantity keys are rejected/echoed:

- `sell_power_export`: `priceCents`, `tariffCentsPerKwh`, `exportKwh` are filtered into `ignoredArgs` (`:105-107`), and the quote comes from `powerExportQuoteCents(state)`.
- `convert_field_to_energy` has a hand-written closed schema (`technology` enum required, field id alternative) so a native caller can express the call; `acres` is bounded by the engine quote.
- The export tools are lien-gated over the meter and every converted site id (`powerExportLienBlock`, `:82-95`).

## What is broken

- `settle_energy_contracts` takes no arguments and derives everything from state, which is correct, but it is also a manual annual action with no lifecycle caller: if the agent forgets to call it, no revenue accrues and no notice is raised (the energy shortfall note is document-only).
- The two export names are a canonical/alias pair; both are registered, which is intentional but means two provider-visible names for one action.

## Fix

Emit a settlement-due notice from the Night pass (or an alert with `enablingTool: 'settle_energy_contracts'`) so the annual revenue is not silently forfeited.

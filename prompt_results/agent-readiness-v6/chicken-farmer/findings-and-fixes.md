# Findings and fixes — chicken farmer

Severity: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift).

## CHK-01 — High — persona economics unproven; reference profitability is not persona evidence

**Finding (source-verified + committed-artifact).** The core poultry mechanics are live, but no fixed-seed layer-only or broiler-only margin is published. Root `README.md:3–5` and `docs/reference/scripted-year-baseline.json` report a mixed crop-and-layer script unprofitable on seed 1; that artifact is dated evidence, not a persona proof. No public-dispatcher probe was run in this audit, so no runtime success is claimed.

**Fix.** Add a seed-1 layer-only and broiler-only driver assertion with a positive NAV delta, or publish a catalog-derived margin band in `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` marked as an estimate.

**Regression scenarios.** Positive: 365-day layer-only run ends with a POSIX ledger-balanced, positive-NAV result. Negative: zero-feed run produces mortality alerts and no phantom egg revenue.

## CHK-02 — Medium — incubator cap forces multi-batch hatchery flow

**Finding (source-verified).** `src/farmbench/engine/poultry.ts#DEFAULT_INCUBATOR_CAPACITY_EGGS = 500` (line 31) vs `HERD_CAPACITY_CAPS.broiler = 2500` (`tools/livestock/registry-livestock-sales.ts:1317`). A full broiler flock needs five separate `set_eggs` calls; `poultryAlerts` emits the multi-batch guidance at `poultry.ts:602`. Reachable but repetitive, and the hatched chicks may age while waiting for later batches.

**Fix.** Let `set_eggs` plan up to `MAX_POULTRY_BATCHES = 12` sequential batches in one call and return `batchesPlanned` plus expected placement days.

**Regression scenarios.** Positive: one `set_eggs eggs:2500` call yields five scheduled batches and five later `place` opportunities. Negative: `eggs > 12 * capacity` returns `VALIDATION_ERROR` with the cap in `data`.

## CHK-03 — Medium — care/sale actions split across tool names; advertised enum wider than handler table

**Finding (source-verified).** `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` claims feed/water/collect first and delegates other actions to husbandry/follow-up/depth layers (`lat.md/tool-plumbing.md#Livestock action tables`). `manage_poultry` owns register/set_eggs/place/light/molt/status. `MANAGE_LIVESTOCK_ACTIONS` therefore overstates what the single handler table directly owns, and an agent searching only `manage_poultry` misses daily care.

**Fix.** Publish a `poultryNextActions` array in `buildObservation` (`engine/observe.ts#buildObservation`) that lists due actions with their owning tool name and action, and include the owning tool in `VALIDATION_ERROR` responses from the generic router.

**Regression scenarios.** Positive: a new layer herd observation names both `manage_poultry action:set_eggs` and `manage_livestock action:feed`. Negative: an unknown action returns a code naming the owning tool, not a generic `NOT_FOUND`.

## CHK-04 — Medium — registered vs unregistered egg accrual is hidden state

**Finding (source-verified).** `manage_poultry` description (`tools/registry/poultry.ts:31–32`) says unregistered flocks keep legacy head-count egg accrual. `layerProductionFactor` (`engine/poultry.ts:446`) is only consumed for registered cycles via `livestock-tick-helpers.ts:353` and `species-husbandry.ts:242`. An agent that never calls `register` silently loses light/molt multipliers.

**Fix.** Persist `registered` on the herd and expose it in `get_herd_status` and `manage_poultry status`, with `enablingTool: 'manage_poultry action=register'` when false.

**Regression scenarios.** Positive: after `register`, a 14 h light program changes egg accrual after Night. Negative: without `register`, status warns that lighting will not apply.

## CHK-05 — Low — poultry health status lacks a dedicated withdrawal readout

**Finding (source-verified).** Health actions are spread across the layered livestock router, `animalCareToolEntries` and `herdHealthToolEntries`; sale release relies on the shared `livestockSaleGate` (`engine/livestock-sale-gate.ts:274`). No poultry-specific status reports the withdrawal `untilDay` or standstill state before a sale attempt.

**Fix.** Add `get_poultry_health_status` returning `withdrawalUntilDay`, `standstillActive`, `enablingTool` per gate.

**Regression scenarios.** Positive: after treatment, status shows the exact day sales reopen. Negative: during withdrawal, every outlet returns the same gate code.

## Verified working (no finding)

- One provider-visible `manage_poultry` with a complete closed schema (`tools/registry/poultry.ts:23`).
- Hatchery/layer Night passes have a live owner-only caller (`engine/labor-system.ts:694–695`).
- Timing constants fit the horizon (21 + 126, 63 days; `poultry.ts:23–26`).
- Egg/dozen conversion and state-derived egg quality are live (`registry-livestock-sales.ts:485–487,213,240`).
- `process_livestock` mints `spent-hens`/`meat-chicken` lots (`animal-care.ts:1020`).
- Shared sale gate and unique head/value write-down (`livestock-sale-gate.ts:274`, `livestock-value.ts:129`).

## Evidence limits

All findings source-verified; runtime not re-probed. No `bun test`, full check chain, or live model run. Persona profitability not established.

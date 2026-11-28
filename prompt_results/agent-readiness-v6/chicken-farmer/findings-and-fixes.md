# Findings and fixes — chicken farmer

Severity: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift).

Labels: **source-verified** (current source read), **committed-artifact** (dated reference), **runtime-probed** (none this audit), **historical** (prior audit only). All five prior CHK findings were re-verified and remain present.

## CHK-01 — High — persona economics unproven; reference profitability is not persona evidence

**Finding (source-verified + committed-artifact).** No fixed-seed layer-only or broiler-only margin is published. `README.md:3` and `docs/reference/scripted-year-baseline.json` report the shipped mixed crop-and-layer driver unprofitable on seeds 1–3 (−20,105,289 / −26,548,381 / −13,077,812 cents). No public-dispatcher probe was run, so no runtime success is claimed. Technical support and economic viability are reported separately.

**Fix.** Add seed-1 layer-only and broiler-only driver assertions with a positive NAV delta, or publish a catalog-derived margin band in `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` marked as an estimate.

**Regression scenarios.** Positive: 365-day layer-only run ends with a balanced ledger and positive NAV. Negative: zero-feed run produces mortality alerts and no phantom egg revenue.

## CHK-02 — Medium — incubator cap forces multi-batch hatchery flow

**Finding (source-verified).** `src/farmbench/engine/poultry.ts#DEFAULT_INCUBATOR_CAPACITY_EGGS` = 500 (`:31`) versus `HERD_CAPACITY_CAPS.broiler` = 2,500 (`tools/livestock/registry-livestock-sales.ts`). A full broiler flock needs five separate `set_eggs` calls; `poultryAlerts` emits the multi-batch guidance at `poultry.ts:602`. Reachable but repetitive, and early-hatched chicks age while later batches wait.

**Fix.** Let `set_eggs` plan up to `MAX_POULTRY_BATCHES = 12` sequential batches in one call and return `batchesPlanned` plus expected placement days.

**Regression scenarios.** Positive: one `set_eggs eggs:2500` call yields five scheduled batches and five later `place` opportunities. Negative: `eggs > 12 * capacity` returns `VALIDATION_ERROR` with the cap in `data`.

## CHK-03 — Medium — care/sale actions split across tool names; advertised enum wider than handler table

**Finding (source-verified).** `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` claims feed/water/collect and delegates other actions to husbandry/follow-up/depth layers (`lat.md/tool-plumbing.md#Livestock action tables`). `manage_poultry` owns register/set_eggs/place/light/molt/status. The advertised action enum therefore overstates what the single handler table directly owns, and an agent searching only `manage_poultry` misses daily care.

**Fix.** Publish a `poultryNextActions[]` array in `engine/observe.ts#buildObservation` that lists due actions with owning tool and action; include the owning tool in `VALIDATION_ERROR` responses from the generic router.

**Regression scenarios.** Positive: a new layer herd observation names both `manage_poultry action:set_eggs` and `manage_livestock action:feed`. Negative: an unknown action returns a code naming the owning tool, not generic `NOT_FOUND`.

## CHK-04 — Medium — registered vs unregistered egg accrual is hidden state

**Finding (source-verified).** The registration seam is the presence of `herd.poultryCycle` (`engine/poultry.ts:4`, created by `registerPoultryCycle` at `:102`). `layerProductionFactor` (`poultry.ts:404+`) is consumed only for registered cycles via `livestock-tick-helpers.ts:352` and `species-husbandry.ts:242`. There is no `registered` flag in `get_herd_status` or `manage_poultry status`, so an agent that never calls `register` silently loses light/molt multipliers.

**Fix.** Persist/expose `registered` (derived from `poultryCycle !== undefined`) in `get_herd_status` and `manage_poultry status`, with `enablingTool: 'manage_poultry action=register'` when false.

**Regression scenarios.** Positive: after `register`, a 14 h light program changes egg accrual after Night. Negative: without `register`, status warns that lighting will not apply.

## CHK-05 — Low — poultry health status lacks a dedicated withdrawal readout

**Finding (source-verified).** Health actions are spread across the layered livestock router, `animalCareToolEntries` and `herdHealthToolEntries`; sale release relies on shared `livestockSaleGate` (`engine/livestock-sale-gate.ts`). No poultry-specific status reports the withdrawal `untilDay` or standstill state before a sale attempt.

**Fix.** Add `get_poultry_health_status` returning `withdrawalUntilDay`, `standstillActive`, and `enablingTool` per gate.

**Regression scenarios.** Positive: after treatment, status shows the exact day sales reopen. Negative: during withdrawal, every outlet returns the same gate code.

## Verified working (no finding; source-verified)
- One provider-visible `manage_poultry` with a closed schema (`tools/registry/poultry.ts`).
- `advanceHatcheryNight` / `advanceLayerProgramNight` have live owner-only Night callers (`engine/labor-system.ts`).
- Timing constants fit the horizon (21 + 126; 63 days — `poultry.ts:23–26`).
- Egg/dozen conversion and state-derived egg quality are live (`registry-livestock-sales.ts:485–487,213,240`).
- `process_livestock` mints `spent-hens`/`meat-chicken` lots (`animal-care.ts:1020`).
- Shared sale gate and unique head/value write-down (`livestock-sale-gate.ts`, `livestock-value.ts`).

## Now-fixed / resolved since prior audit
No prior CHK finding was resolved. Two recently remediated generic gaps this persona depends on were re-confirmed: caller-forged husbandry `skill` is now ignored by `engine/routine-husbandry.ts#routineOperatorSkill` (v4 wave 1), and the unified `engine/livestock-sale-gate.ts#livestockSaleGate` plus `engine/livestock-value.ts#removeHeadAndValue` govern all livestock outlets (v4 remediation sweep).

## Evidence limits
All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.

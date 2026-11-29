# Findings and fixes — chicken farmer (current source)

Severity: Critical / High / Medium / Low as defined in the prompt. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audit only). Each open finding was re-derived from current source.

## CHK-01 — High — persona economics unproven; reference profitability is not persona evidence (STILL OPEN)

**Finding (source-verified + committed-artifact).** No fixed-seed layer-only or broiler-only margin is published. `README.md:3` and `docs/reference/scripted-year-baseline.json` report the shipped mixed crop-and-layer driver unprofitable on seeds 1–3 (−20,105,289 / −26,548,381 / −13,077,812 cents). No public-dispatcher probe was run, so no runtime success is claimed. Technical support and economic viability are reported separately.

**Fix.** Add seed-1 layer-only and broiler-only driver assertions with a positive NAV delta, or publish a catalog-derived margin band in `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` marked as an estimate.

**Regression scenarios.** Positive: 365-day layer-only run ends with a balanced ledger and positive NAV. Negative: zero-feed run produces mortality alerts and no phantom egg revenue.

## CHK-03 — Medium — care/sale actions split across tool names; advertised enum wider than handler table (STILL OPEN)

**Finding (source-verified).** `tools/livestock/registry-livestock.ts#manageLivestock` advertises feed/water/collect and delegates other actions to husbandry/follow-up/depth layers (`lat.md/tool-plumbing.md` action tables). `poultryToolEntries` (`tools/registry/poultry.ts:23`) owns register/set_eggs/place/light/molt/status. No `poultryNextActions[]` array was found in `engine/observe*.ts`, so the advertised action enum overstates what a single handler table directly owns, and an agent searching only `manage_poultry` misses daily care.

**Fix.** Publish a `poultryNextActions[]` array in `src/farmbench/engine/observe.ts#buildObservation` listing due actions with owning tool and action; include the owning tool in `VALIDATION_ERROR` responses from the generic router.

**Regression scenarios.** Positive: a new layer herd observation names both `manage_poultry action:set_eggs` and `manage_livestock action:feed`. Negative: an unknown action returns a code naming the owning tool, not generic `NOT_FOUND`.

## CHK-04 — Medium — registered vs unregistered egg accrual is hidden state (STILL OPEN)

**Finding (source-verified).** The registration seam is `herd.poultryCycle` (`poultry.ts`, created by `registerPoultryCycle:112`). `layerProductionFactor` (`poultry.ts:475`) is consumed only for registered cycles via the livestock-tick helpers and species-husbandry. The `manage_poultry` schema description (`tools/registry/poultry.ts:32`) states "Unregistered flocks keep head-count purchasing and daily egg accrual unchanged", but there is still no `registered` flag in `get_herd_status` or `manage_poultry status`; an agent that never calls `register` silently loses light/molt multipliers.

**Fix.** Persist/expose `registered` (derived from `poultryCycle !== undefined`) in `get_herd_status` and `manage_poultry status`, with `enablingTool: 'manage_poultry action=register'` when false.

**Regression scenarios.** Positive: after `register`, a 14 h light program changes egg accrual after Night. Negative: without `register`, status warns that lighting will not apply.

## CHK-05 — Low — poultry health status lacks a dedicated withdrawal readout (STILL OPEN)

**Finding (source-verified).** Health actions are spread across the layered livestock router, `animalCareToolEntries` and herd-health tools; sale release relies on shared `livestockSaleGate`. `withdrawalUntilDay` exists in engine/animal state (`livestock-nutrition.ts:771`, `registry-livestock-husbandry.ts:1124`) but no `get_poultry_health_status` tool was found in current source. There is no poultry-specific status reporting withdrawal `untilDay` or standstill before a sale attempt.

**Fix.** Add `get_poultry_health_status` returning `withdrawalUntilDay`, `standstillActive`, and `enablingTool` per gate.

**Regression scenarios.** Positive: after treatment, status shows the exact day sales reopen. Negative: during withdrawal, every outlet returns the same gate code.

## Verified working (no finding; source-verified)

- One provider-visible `manage_poultry` entry with a closed action schema (`tools/registry/poultry.ts:23`).
- `advanceHatcheryNight` / `advanceLayerProgramNight` have live owner-only Night callers (`labor-system.ts:694-695`).
- Timing constants fit the horizon (incubation 21 + pullet rearing 126; broiler growout 63 — `poultry.ts`).
- Egg/dozen conversion and state-derived egg quality are live (`tools/livestock/registry-livestock-sales.ts`).
- `process_livestock` mints `spent-hens`/`meat-chicken` lots (`tools/registry/animal-care.ts`).
- Shared `livestockSaleGate` and unique head/value write-down govern all livestock outlets.
- Poultry/predation invariants in `engine/state/invariants-livestock.ts`.

## Now-fixed / resolved since prior audit

**CHK-02 resolved** (see README) — one `set_eggs` call now plans up to 12 batches with `batchesPlanned`/`expectedPlacementDays`; no longer a five-call friction. Re-confirmed fixed: caller-forged husbandry skill is ignored; unified sale gate + head/value write-down.

## Evidence limits

All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.

# Findings and fixes — chicken farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### CHK-01 — High — persona economics unproven; reference profitability is not persona evidence

**Finding (source-verified).** No fixed-seed layer-only or broiler-only margin is published. `README.md:3` and `docs/reference/scripted-year-baseline.json` report the shipped mixed crop-and-layer driver unprofitable on seeds 1–3 (−20,105,289 / −26,548,381 / −13,077,812 cents). No public-dispatcher probe was run, so no runtime success is claimed. Technical support and economic viability are reported separately.

**Fix.** Add seed-1 layer-only and broiler-only driver assertions with a positive NAV delta, or publish a catalog-derived margin band in `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` marked as an estimate.

**Positive regression scenario (proposed).** 365-day layer-only run ends with a balanced ledger and positive NAV.

**Negative regression scenario (proposed).** zero-feed run produces mortality alerts and no phantom egg revenue.

### CHK-03 — Medium — care/sale actions split across tool names; advertised enum wider than handler table

**Finding (source-verified).** `tools/livestock/registry-livestock.ts#manageLivestock` advertises feed/water/collect and delegates other actions to husbandry/follow-up/depth layers (`lat.md/tool-plumbing.md` action tables). `poultryToolEntries` (`tools/registry/poultry.ts:23`) owns register/set_eggs/place/light/molt/status. No `poultryNextActions[]` array was found in `engine/observe*.ts`, so the advertised action enum overstates what a single handler table directly owns, and an agent searching only `manage_poultry` misses daily care.

**Fix.** Publish a `poultryNextActions[]` array in `src/farmbench/engine/observe.ts#buildObservation` listing due actions with owning tool and action; include the owning tool in `VALIDATION_ERROR` responses from the generic router.

**Positive regression scenario (proposed).** a new layer herd observation names both `manage_poultry action:set_eggs` and `manage_livestock action:feed`.

**Negative regression scenario (proposed).** an unknown action returns a code naming the owning tool, not generic `NOT_FOUND`.

### CHK-04 — Medium — registered vs unregistered egg accrual is hidden state

**Finding (source-verified).** The registration seam is `herd.poultryCycle` (`poultry.ts`, created by `registerPoultryCycle:112`). `layerProductionFactor` (`poultry.ts:475`) is consumed only for registered cycles via the livestock-tick helpers and species-husbandry. The `manage_poultry` schema description (`tools/registry/poultry.ts:32`) states "Unregistered flocks keep head-count purchasing and daily egg accrual unchanged", but there is still no `registered` flag in `get_herd_status` or `manage_poultry status`; an agent that never calls `register` silently loses light/molt multipliers.

**Fix.** Persist/expose `registered` (derived from `poultryCycle !== undefined`) in `get_herd_status` and `manage_poultry status`, with `enablingTool: 'manage_poultry action=register'` when false.

**Positive regression scenario (proposed).** after `register`, a 14 h light program changes egg accrual after Night.

**Negative regression scenario (proposed).** without `register`, status warns that lighting will not apply.

### CHK-05 — Low — poultry health status lacks a dedicated withdrawal readout

**Finding (source-verified).** Health actions are spread across the layered livestock router, `animalCareToolEntries` and herd-health tools; sale release relies on shared `livestockSaleGate`. `withdrawalUntilDay` exists in engine/animal state (`livestock-nutrition.ts:771`, `registry-livestock-husbandry.ts:1124`) but no `get_poultry_health_status` tool was found in current source. There is no poultry-specific status reporting withdrawal `untilDay` or standstill before a sale attempt.

**Fix.** Add `get_poultry_health_status` returning `withdrawalUntilDay`, `standstillActive`, and `enablingTool` per gate.

**Positive regression scenario (proposed).** after treatment, status shows the exact day sales reopen.

**Negative regression scenario (proposed).** during withdrawal, every outlet returns the same gate code.

## Resolved since the prior audit

- **CHK-02 resolved** — one `set_eggs` call plans up to `MAX_POULTRY_BATCHES = 12` batches and returns `batchesPlanned`/`expectedPlacementDays` (`engine/poultry.ts#setEggs`). Also re-confirmed fixed: caller-forged husbandry `skill` ignored (`engine/routine-husbandry.ts#routineOperatorSkill`); unified `livestock-sale-gate.ts#livestockSaleGate` with head/value write-down on every outlet.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/poultry.ts#poultryNextActions`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Changed files: `src/farmbench/engine/poultry.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.

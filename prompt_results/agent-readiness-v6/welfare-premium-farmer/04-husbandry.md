# 50.4 Husbandry — functional (immediate + Night paths share risk authority)

| Tool/action | Registration | Handler | Mutation | Night caller | Persisted | Observation | Ledger/NAV | File:symbol | Gate |
|---|---|---|---|---|---|---|---|---|---|
| `manage_livestock breed/assist_birth/parturition|calving` `M/A/E` | `livestock.ts:86`, actions enum `registry-livestock.ts:3273-3284` | husbandry layer (`assistBirthLivestock`, `parturitionLivestock`) | birth/complication records, vet fees | `dystociaAtCalving` (`tick:960`) for unattended | procedures, litter, genetics records | complication fees posted at assist | `registry-livestock-husbandry.ts:750,1440,1562-1565`; `livestock-husbandry.ts:635 dystociaAtCalving`; `livestock-ration.ts:609 dystociaRisk` | Executed ✓ |
| Routine procedures (dehorn/castrate/etc) | husbandry layer | `applyRoutineProcedure` caller `:1396` | paid procedure record + skill gate | procedure score feeds welfare + sale multiplier | `herd.procedures[]` | outcome/complication | fee posting | `engine/routine-husbandry.ts:213`; `livestock-welfare.ts:198,234 procedureSaleMultiplier` | ✓ |
| `husbandry_task task=shear` | animal-care `:295` | care handler `:577-599` | wool lot (once/yr), relief seam | `shearReliefActive` (`husbandry:1823`) in discipline heat/fly legs | `woolLastShearYearIndex`, wool inventory | wool lb/grade/value | wool at catalog price×grade | `livestock-husbandry.ts:1839 shearingYield` | ✓ |

Double-credit check (source-verified): immediate `assist_birth` computes `dystociaRisk` (`husbandry-tools:568,790` — note prompt names `livestock-ration.ts#dystociaRisk`, current owner is that file `:609`, imported into husbandry engine `:32`); Night `dystociaAtCalving` (`husbandry:635-652`) re-derives from `dystociaRisk` for unattended calvings. Paths are alternatives (attended now vs unattended Night), not sequential credits on the same birth in code read; operator skill at assist is state-derived via worker/owner seam checks in handler (same pattern as care, `:388-416` animal-care). `get_herd_status` foundation branch also publishes `damSideDystociaRisk` (`foundation.ts:358,461-494`) ✓ observable before the event.

Procedure price leg: `procedureAdjustedSaleCents` (`livestock-sale-gate.ts:145`) applied on live sell (`registry-livestock.ts:2480,2645`) with `procedureSaleMultiplier` 0.97–1.03 — bounded, same history as welfare procedureScore (`livestock-welfare.ts:198-199,234-240`).

Gate: Exposed ✓ Reachable ✓ Executed ✓ Effective ✓ Observable ✓ Settled ✓ Repeatable ✓ (annual shear guard; procedure records bounded).

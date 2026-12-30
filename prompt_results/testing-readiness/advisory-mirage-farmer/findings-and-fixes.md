# Findings and fixes

Re-derived on 2026-12-29 from fixed-seed probes (seed 1, plus seed 3 for proxy lanes) and static inspection of the current tree. Ranked by severity. No hidden cash/NAV credit was found.

## F1 — Medium: `sprayDepositCell` is wired into the live grid tick but documented as advisory-only

- **Evidence:** `lat.md/spatial-internals.md#Cell kernels` states `sprayDepositCell` "is advisory-only — no live engine system calls it". In code, `src/farmbench/engine/spatial/grid-tick.ts:1153` calls `sprayDepositCell` inside `applyGridTickToState`, writes its `damage` into `layers.damage01` (1159-1161), folds it into `physicalQuality` (1162) → `accumulateQualityTick` (1164) → `closeDayCell`/`qDay` (1440-1445). `qDay` is a settlement input: `src/farmbench/engine/realism/zone-nav.ts:40-43` multiplies growing-crop value by `qDay`, and `gridQualityFactorFor` (`grid-tick.ts:280`) is consumed by `crop-completion.ts:1434` and `crop-completion-harvest.ts:735`.
- **Runtime:** 2.0× label gives `damage = 0.2`, and the closed day quality fell to `0.97793`. A crafted `gridQuality.qDay` of `1 / 0.8 / 0.5 / 0` moved NAV by `0 / -168,000 / -420,000 / -840,000` cents. This is a debit, not a credit, and only fires with a live over-rate spray and a cropped zone stand.
- **Stale reference:** `src/farmbench/validity/authority-map.ts:104-109` (entry `sprayDepositCell`) says the call is at `grid-tick.ts:712`; the current call is line 1153.
- **Fix (choose intent):**
  - If the contract is "advisory-only": replace the `sprayDepositCell` call in `src/farmbench/engine/spatial/grid-tick.ts:1153-1162` with the live spray-damage kernel (for example `sprayDamageForDeposit` in `src/farmbench/engine/spatial-nutrients-spray-health.ts`), leaving `sprayDepositCell` for advisory/test use, and add a unit test asserting `applyGridTickToState` does not invoke it.
  - If the live coupling is intended: update `lat.md/spatial-internals.md#Cell kernels` to state the kernel writes cell damage/quality on the live grid path, and update `src/farmbench/validity/authority-map.ts:107` to line `1153`. Add a regression test that an over-label deposit lowers `qDay`.

## F2 — Low: Export-meter receivable enters NAV before `settlePowerExport`

- **Evidence:** `src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus` (691) → `creditPowerExportMeter` (623) writes `extendedSystems.power.exportMeterKwh`. `src/farmbench/engine/scoring.ts:908-910` adds `powerExportQuoteCents(state).creditCents` to the NAV `receivables` bucket.
- **Runtime:** installing a 20 kW generator and calling `creditStandalonePowerSurplus(base, 100000)` moved NAV `+3,840` cents (cash unchanged, receivables `+3,840`); `settlePowerExport` then moved cash `+3,840` and left NAV unchanged. No debug: `creditStandalonePowerSurplus` has no tool caller, so an agent cannot reach this mutation. `lat.md/scoring.md#NAV and outcomes` does not mention the export receivable.
- **Fix:** add one sentence to `lat.md/scoring.md#NAV and outcomes` or `#Optional NAV buckets and settlement posting` stating that metered `exportMeterKwh` is carried in `receivables` at the catalog tariff and becomes cash only on `settlePowerExport`. If the intended contract is zero NAV effect until settlement, remove `exportReceivableCents` at `src/farmbench/engine/scoring.ts:908-910` and require `settlePowerExport` for both NAV and cash.

## F3 — Low: `survivorsAfterDays` has no public tool surface

- **Evidence:** `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` (292) is only called by `cohortSurvivorProjection` (303), which is re-exported at `src/farmbench/engine/livestock.ts:5` but has no tool or tick caller. `grep` over `src/farmbench/tools` finds no survivor projection action.
- **Effect:** the prompt's "project survivors" advisory route cannot be exercised by an agent through the dispatcher; it is reachable only by direct engine calls.
- **Fix:** either expose a read-only projection block in `get_herd_status` (for example `survivorProjection: cohortSurvivorProjection(...)`) or remove the unused re-export (`src/farmbench/engine/livestock.ts:5`) and document that survivor projections are not part of the public surface.

## F4 — Informational: Published proxy lanes carry synthetic positive deltas

- **Evidence:** `docs/reference/scripted-year-baseline.json` contains 7 `"proxy": true` lens entries (ids 59-65) with positive `deltaCents`; `V6_PERSONA_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1684`) has 23 of 24 lanes marked `proxy: true`, including all 10 `REAL_TOOL_PERSONA_LENSES` (`src/farmbench/validity/persona-lanes.ts:140`).
- **Runtime:** removing the proxy transform collapses the delta to `0`; the transform alone produces the delta (`38,980` on the sampled V6 lane). No scored attempt NAV is affected: `scoreFarmRun` does not read the counterfactual harness.
- **Fix:** no behaviour change required. Add a note in `lat.md/validity-evidence.md#Counterfactual lens harness` that positive `deltaCents` on a `proxy: true` lane is synthetic and not a booked mechanic effect, and consider a test asserting that any `proxy: true` published lane's delta is attributable only to its transform.

## F5 — Informational: Unrelated failing dispatcher test

- **Evidence:** `tests/unit/engine/emergency-response.test.ts:116` expects `UNKNOWN_ID` for `open_incident({kind:'dragon'})` but the dispatcher returned `NOT_FOUND` (9 pass, 1 fail in the focused run).
- **Scope:** not an advisory-settlement issue and not modified here. Reported so the failure is not mistaken for a regression from this audit.

## Score-effect summary

| Advisory path | Cash effect | NAV effect |
|---|---|---|
| `scoreEventResponse` | 0 | 0 |
| `creditStandalonePowerSurplus` | 0 | 0 in cash; `+meter × tariff` as receivable when called directly (no tool caller) |
| `survivorsAfterDays` / genetics projections | 0 | 0 |
| `sprayDepositCell` (live via grid tick) | 0 | negative via `qDay` when deposit > 1.5× label (debit, F1) |
| `get_grid_status` / forged grid summary | 0 | 0 |
| `cropSaleRedirectFor` | 0 | 0 |
| `proxy: true` persona lanes | 0 on scored attempts; synthetic counterfactual delta only (F4) | same |

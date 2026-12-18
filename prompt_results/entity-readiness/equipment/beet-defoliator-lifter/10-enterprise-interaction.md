# Stage 10 — Interaction with the crop and enterprise served

**Stage verdict: Partially functional.** Evidence: source-verified (+ committed-artifact for quality bands/window).

## Requirement → implementation trace

| Requirement | Source authority | Assessment |
|---|---|---|
| Co-op contract gate enforced before lifting and before settlement | `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` contains `sugar_beet`, `#CONTRACT_FALLBACK_AUTHORISED_CROPS` contains it, `#contractSettlementMode` → `spot_fallback` without a contract; `crop-completion-harvest.ts` applies `CONTRACT_FALLBACK_FACTOR=0.8`; `observe.ts` explicitly says "not a hard gate"; `lat.md/crop-operations.md:74` "sugar beet falls back to 0.8x spot" | ⚠ Finding BEET-AUD-01 |
| `sugarBeetQuality` grades 11–21% sugar and 4–20% tare from persisted state | `crop-quality.ts#SUGAR_BEET_QUALITY_BANDS` (11–21, base 16.5; 4–20, base 6), `#sugarBeetGradeForMeasuredQuality` (US No.1 ≥16% & ≤10% tare; US No.2 ≥14% & ≤14%), `#sugarBeetValueFactorForMeasuredQuality` (0.75–1.2), `#sugarBeetQuality` reads cumulative quality, N, water, days delayed; called from `crop-completion-harvest.ts:999–1026` | ✅ |
| 10–30 day clamp hold + frost protection change quality over nights | `crop-quality.ts#rootHoldingDays` = 20 days (catalog 240–720 h), `#rootHoldingWindowStatus/#rootHoldingAlerts`, `#rootFrostExposureLossPct` (0.5%/sub-zero degree cap 5%), `#applyRootFrostExposure` regrades unprotected lots, `#advanceStoredCropQuality` nightly shrink/regrade; `storage.ts#protect_clamp_lot` sets `clampCondition:'protected'` | ✅ |
| `applyCropWorkOrderCompletion`/`applyFieldOperationCompletion` book lift and defoliation | `crop-completion.ts#applyCropWorkOrderCompletion` routes `harvest_crop` → `applyHarvestCompletion` (lift booked); neither function books defoliation (no `defoliate` operation) | ⚠ Finding BEET-AUD-04 |
| `buildObservation` reports sugar, tare, clamp days, frost risk, next tool | `observe.ts:462–535` publishes `sugarPct`, `tarePct`, `grade`, `clampDays`, `frostProtected`, `storageLossPct`, `CLAMP_HOLD_EXCEEDED`, `CONTRACT_FALLBACK_APPLIED` with enabling tools `deliver_to_coop` / `sign_marketing_contract` | ✅ |
| Lifting outside scope or without contract consequential or explicitly refused | Outside scope: refused at activation (`IMPLEMENT_INCOMPATIBLE`) and priced 6% scope-reject at settlement. Without contract: not refused; 0.8 fallback + alert | ⚠ partial |

## Complete loop trace

Exposed: contract/clamp/observation tools registered. ✅ Reachable: contract via `sign_marketing_contract`; clamp via `store_root_crop`/`protect_clamp_lot` with catalog holding window. ✅ Executed: harvest completion grades sugar/tare from persisted stand/soil/weather; clamp decay at Night. ✅ Effective: grade/value/quantity, clamp days and frost loss all persist. ✅ Observable: alerts with enabling tools. ✅ Settled/durable: lot quality persisted; `assertStateInvariants` covers histories/graded lots. ✅ Repeatable: catalog-anchored bands. ✅

## Evidence matrix

| Symbol | What it proves | Class |
|---|---|---|
| `crop-quality.ts#SUGAR_BEET_QUALITY_BANDS/#sugarBeetQuality/#rootHoldingDays/#applyRootFrostExposure` | grading + clamp decay | source-verified + committed-artifact |
| `crop-completion-harvest.ts:999–1026,1275–1287` | lift quality + scope-reject | source-verified |
| `timing-curves.ts#contractSettlementMode/#CONTRACT_FALLBACK_FACTOR` | soft contract fallback | source-verified |
| `observe.ts:462–535` | sugar/tare/clamp/frost/contract disclosure | source-verified |
| `crop-completion.ts#applyCropWorkOrderCompletion`, `crop-operations.ts#applyFieldOperationCompletion` | lift booked, defoliation absent | source-verified |
| `grain-handling.json:194` | 240–720 h holding → 20 days | committed-artifact |

## Findings

- **BEET-AUD-01 (Medium)** — co-op contract is a 0.8 fallback, not a hard gate before lifting/settlement.
- **BEET-AUD-02 (Medium)** — full weight-clamp not checked at lift acceptance (cross-reference stage 6).
- **BEET-AUD-04 (Medium)** — defoliation is not a bookable/settled operation.

## Resolved since prior audit

`BT9-COOP-GATE` and `BT9-CLAMP-PREFLIGHT` were previously "historical, not re-verified"; both are now re-verified against current source and carried as open findings BEET-AUD-01/02.

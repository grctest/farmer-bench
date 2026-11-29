# Verification record — flower cutting crew (current-source re-run)

## Parameters recorded
- **Seed:** 1–3 only as published reference; no flower-crew fixed-seed run. **Ruleset:** `standard`. **Opening scenario:** scripted crop-and-layer `survivalist` reference driver. **Horizon:** 365 days.
- **Dispatcher probe:** not run (operator authorization not given). Runtime behavior marked **not re-probed**.

## Evidence classes used
- **source-verified** — every finding and every "verified working" claim re-derived by direct reads of current `src/` and `lat.md/` in this re-run.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`, `README.md` published NAVs (dated evidence only).
- **runtime-probed** — none.
- **historical** — prior audit findings retained only as leads; none used to establish current status.

## Re-verification log (claimed gap → current source result)
- F-01 per-cut hours/cut rate → still absent (no `stemCutRate`; `applyFlowerHarvestCompletion:1190` books no hours). STILL OPEN.
- F-02 specialty/operation mapping → `WORKER_SPECIALTIES:29-34`, `SPECIALTY_FOR_OPERATION:235-254`, `WORK_ORDER_OPERATIONS:17-47` unchanged. STILL OPEN.
- F-03 owner labour zero hours → `labor-system.ts:839` `ownerLaborCostCents(0)` unchanged. STILL OPEN.
- F-04 cut task kind → `TASK_KIND_SPECS` has no flower-cut kind. STILL OPEN.
- F-05 cut PPE → `PPE_PROFILES:132-157` has no `cut_gloves`. STILL OPEN.
- F-06 skill hours source → `crop-completion.ts:1298` value-only multiplier. STILL OPEN.
- Now-fixed check: none. Generic systems and flower lifecycle re-confirmed live, not findings.

## What was not claimed
No runtime success, no dispatcher path proof, no persona profitability. Source arithmetic proves the cut has no skilled per-cut hour binding; it cannot prove a dispatcher path succeeds.

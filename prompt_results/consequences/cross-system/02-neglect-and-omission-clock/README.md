# Consequence audit 02 - neglect and omission clock

## Scope
What happens when a required chore, delayed pass, skipped harvest or missed milking is simply not done, and how neglect compounds across ticks, phases and years. A clock counts only when the missed action advances a persisted counter, changes settlement, and is observable before the loss is irreversible. Omission surfaces audited: herd care, feed/water reserve, milking, harvest/window, maintenance/calibration, waste/deadstock, owner workload, exactly-once clocks and observation.

## Run identity
- Date: 2026-12-18. Workspace `/workspace/farmer-bench` is not a git repository, so no commit hash is available; evidence is pinned to file paths and symbols read this session.
- Seed `1`, ruleset `standard`, opening scenario `src/farmbench/engine/scenario.ts#buildStartingState` (one layer herd `H-001`, 60 head; no dairy herd, no waste seam, no care ledger), observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days.
- Repeat seeds `2` and `3`, and the 730-day multi-season horizon, are reasoned from source but were **not executed**. `realism_v1` / `individual` detail is noted only where per-animal or per-zone attribution changes a conclusion (dairy tank, egg contamination, disease SEIR).
- Runtime is **not re-probed**: no probe is authorized. No tests, lint, typecheck, `lat check`, full checks or live providers were run.

## Evidence classes
- **source-verified** - the named symbol was read in `src/farmbench/**` this session and its behaviour is as stated.
- **committed-artifact** - the claim comes from `lat.md/**`, root `README.md` or `CHANGELOG.md` as committed documentation; it is not a runtime result.
- **runtime-probed** - none in this audit.
- **historical** - prior `prompt_results/` reports, used only as leads; every carried claim was re-checked against source.

## Overall verdict: Partially functional
The scaffold is real and broadly wired: care ages, reserve shortfalls, mortality debt, tank temperature, service hours, calibration debits, paused/overdue work orders, emergency-response deadline losses and owner fatigue all reach persisted state and Night settlement. The waste collection clock, however, is a warning without a mutation, the notice-to-comply fine clock has no live writer, and the missed-milking counter does not survive a later collect. Those are reported as `F-02-04` through `F-02-12`.

## Technical-support result
**Partially functional.** No crash, non-termination, illegal transition or unbalanced posting was found in the traced paths. The defects are clock-completeness defects: a missed waste collection never advances past its first due event and never posts a fine; `NOTICE_TO_COMPLY` has a reader but no writer; the dead-stock Night deadline uses a fixed midpoint; one `assign_task` path can credit reserves twice for one care record; and the owner-rest/hero-schedule helpers are partly uncalled.

## Economic result
**Partially functional.** Most omissions are priced: hunger/thirst drive mortality and NAV loss, warm-tank milk is dumped with a posted loss, overdue service blocks dispatch, late planting takes the 0.7 fitness factor, spills accrue capped liability, and emergency deadlines post once-keyed losses. The exception is the collection omission, which is economically free in the current source, and the milking omission, whose yield cut is recoverable by a later complete session even though SCC/mastitis debt persists.

## Coverage caveats
- Source-first sampling: every claim in the gate documents was checked at the named symbol, but the whole engine was not read line by line. Untraced subsystems are named as untraced rather than assumed sound.
- No runtime probe, replay or 730-day execution was performed. Gate 10 is therefore `NOT VERIFIABLE` in the runtime sense.
- The standard opening has no dairy herd, no waste seam and no care ledger, so several clocks are reachable only after an agent action or purchase. That reachability itself is recorded as a finding (`F-02-09`).
- Prior reports in this folder are historical. Their resolutions are recorded in `findings-and-fixes.md#resolved-since-prior-audit`.

## Deliverables
- `gate-01-triggerable-and-reachable.md` ... `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`

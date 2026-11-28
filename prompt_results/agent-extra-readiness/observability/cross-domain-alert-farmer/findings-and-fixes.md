# Findings and fixes — cross-domain-alert-farmer

**Lens:** Does the alert fan-in preserve severity order, uniqueness and late-activating seams?
**Verdict:** PARTIAL / FAIL — severity order broken at tail merge.
**Finding count:** 3 open (1 Medium, 2 Low)
Severity order: High > Medium > Low. Every finding cites a file/symbol pair with its live-caller chain, a fixed-seed `--seed 1` dispatcher/observation probe, or both.

## F1 (Medium) — Tail-appended alert feeds bypass the severity sort

`src/farmbench/engine/observe-views.ts#buildObservationTail` sorts `allAlerts` by `alertPriority` then id (2977–2980), but `src/farmbench/engine/observe.ts#buildObservation` appends `cashFlowAlerts`, `domainObservationAlerts` and `copperRiskAlerts` after that sorted array with no re-sort (2762–2767). `cash_flow:payable_wall` and `copper-risk:*` are `high`; `domainAlert` can be `high` (e.g. `power:outage`). A `--seed 1` day-360 probe observed `farmplan:unfiled` and `power:generator_fuel` (medium) at positions 29–30, below low-severity alerts at 27–28.

**Fix:** Re-sort the concatenated final alerts in `observe.ts` 2762–2767 using `alertPriority` then `byId`, or fold the three extra feeds into `allAlerts` before the existing sort in `observe-views.ts`. Add a regression test asserting non-decreasing priority.

**Evidence:** source-verified (two file/symbol pairs) and runtime-probed (`--seed 1` day-360 severity sequence).

## F2 (Low) — No structural dedup guard after fan-in

No id-keyed collapse exists in `observe-views.ts#buildObservationTail` or in the `observe.ts` tail. Duplicate ids would both appear; the `--seed 1` run showed none because feed ids are prefix-namespaced.

**Fix:** Collapse by id after the final sort, keeping the highest-priority/first-seen record.

**Evidence:** source-verified and runtime-probed (`duplicateAlertIds = []`).

## F3 (Low) — Late-domain alerts reachable but not severity-ordered

`domainObservationAlerts` (observe-alerts.ts 1724+) supplies late-activating domain alerts, but they arrive through the unsorted tail merge, so a critical late-domain alert can be buried under earlier warnings.

**Fix:** Resolved by applying F1; no new wiring required.

**Evidence:** source-verified (`engine/observe-alerts.ts#domainObservationAlerts`) and runtime-probed (day-360 tail entries observed).

## Now-fixed items (verified against current source; stale findings removed)
- Stale finding "alerts are sorted by arrival order and truncated" — resolved for the main fan-in: `allAlerts` is severity-sorted by `alertPriority` and never capped (`observe-views.ts` 2977–2980).
- Stale finding "alerts carry no enabling tool" — resolved: post-fan-in inference fills `enablingTool` (`observe-views.ts` 2965–2976) and `domainAlert` validates it.
- Stale finding "duplicate ids crowd out distinct alerts" — no evidence found; seed 1 has zero duplicates and no cap drops alerts (downgraded to structural Low, F2).
- Stale line-number citations regenerated after the observe/observe-views/observe-alerts split.

## Re-run note
This document replaces the previous audit pack. Every previously claimed gap was re-checked against current `src/`; items resolved by recent changes are recorded above as **now-fixed** and are no longer counted as open findings.

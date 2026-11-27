# Stage 3 — Fan-in

**Claim under test:** trace how `buildObservation` merges feeds into one alert list.

**Source-verified.** `src/farmbench/engine/observe-views.ts#buildObservationTail` lines 2867–2915 builds a single `AlertObservation[]` via array spreads. Lines 2916–2927 `.map` each alert to infer `enablingTool` from the existing value, `salesAlertEnablingTool(typed)`, `typed.requires`, or a `/call ([a-z][a-z0-9_]*)/` regex over the message. Lines 2928–2931 `.sort((l,r) => alertPriority(l) - alertPriority(r) || byId(l,r))`. Then `src/farmbench/engine/observe.ts#buildObservation` appends `cashFlowAlerts` at lines 2655–2659 and assigns `alerts` to the returned observation.

**Critical detail (source-verified):** there is **no `.filter`/`Set` id-collapse anywhere in this chain**, and `buildObservation` does not re-sort after appending `cashFlowAlerts`. Cash-flow alerts therefore land at the **end** of the list regardless of their severity, which can place a `high` finance alert below `low` alerts.

**Runtime-probed.** Day 1 list order was derived from the fan-in sort; no duplicate ids were observed, and no cash-flow alert was present (`cashFlow.critical` false) so the append-order effect was source-verified only, not observed.

**Verdict:** PARTIAL — merge and primary sort work; post-merge append can break the severity invariant, and uniqueness is unimplemented. Findings F2/F3.

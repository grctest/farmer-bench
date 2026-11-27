# Stage 4 — Severity order

**Claim under test:** confirm critical alerts are not pushed below lower-severity alerts by the merge or a later sort.

**Source-verified.** `src/farmbench/engine/observe-alerts.ts#alertPriority` (lines 2346–2351): `high → 0`, `medium → 1`, `low → 2`, undefined → 3. The fan-in sort at `observe-views.ts` lines 2928–2931 uses that priority first and `byId` (`alertPriority` secondary tie-break) second, so critical alerts lead. `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` (lines 36–48) maps zone severity `critical → high`, `warn → medium`, `info → low`, so realism criticals participate correctly.

**Runtime-probed.** In the realism-style state (critical `ZONE_STRESS_ALERT`, critical `PEN_HEALTH_ALERT`, warn `WITHDRAWAL_ACTIVE`), observed alert order began `PEN_HEALTH_ALERT:H-001:C1` (high), `ZONE_STRESS_ALERT:F-001:Z1` (high), then `WITHDRAWAL_ACTIVE:H-001` (medium) — the two late-domain criticals outranked the warn alert, as the lens requires. Day 1 standard alerts were mostly medium and followed id order.

**Caveat.** `buildObservation` appends `cashFlowAlerts` after the sort (observe.ts lines 2655–2659) without re-sorting; a high-severity cash alert could land last. Not triggered in the probed state.

**Verdict:** PASS for the probed case; residual append-order risk noted as F3.

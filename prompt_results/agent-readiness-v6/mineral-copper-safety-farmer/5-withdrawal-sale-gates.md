# 75 Stage 5 — Withdrawal and sale gates

Verdict: **Partially functional** (source-verified). Copper withdrawal persists and blocks through the shared gate, but outcomes diverge by detail tier above 100 head (MN-01, still open in effect) and neither gate result nor disclosure reaches the agent.

| Detail tier | Stamp written | Gate outcome (whole herd) | Scoped sale of clean tail | File:symbol |
|---|---|---|---|---|
| No `individuals` (herd detail) | group `TreatmentRecord` 112 ticks (`copper-<kg>kg`) | `WITHDRAWAL_BLOCKED`, `blockingTreatmentId` | n/a (no ids) | `nutrition:786-814`; `livestock-cohorts.ts:1802-1899` |
| Individuals, head ≤100 | all marked alive stamped `withdrawalUntilDay+28`, dead stamped dead | `WITHDRAWAL_ACTIVE` (all active blocked) | clean ids: none exist | `nutrition:816-882`; `cohorts:1834-1881` |
| Individuals, head >100 | first 100 sorted stamped; remainder clean; `copperAttributionCapped:true` on herd | `COHORT_MIXED_WITHDRAWAL` (still blocked whole-herd) | **allowed** for unstamped ids via cull/process/sell animalIds | `nutrition:819-879`; `cohorts:1861-1888` |
| All outlets | `livestockSaleGate` reads `herd.copperAttributionCapped` → result `attributionCapped/attributionCapHead=100` | field present on gate result | handlers do not forward it; `attributionDisclosure` has no tool/observe consumer | `livestock-sale-gate.ts:97,316-318,414-415`; grep tools: no forwarder |

Parity otherwise holds: every live/product outlet funnels through `livestockSaleGate` (prompt 73 stage 4 table), individual expiry via `checkAnimalSaleAllowed` until-tick (`cohorts:735-746`, year×1460+day×4 domain) vs group `withdrawalTicksRemaining` — same 28-day intent, ±phase rounding. Observable release: minerals/feed results publish `withdrawalTicks/withdrawalDays/blockingTreatmentId` only for the group-treatment (herd-detail) branch (`followups:771-776`); individual-tier results publish `capped/dosedHead/deathsHead` but no days-remaining, and observation/herd-status withdrawal reads group treatments only (`observe-alerts.ts:2500-2510`, `foundation.ts:364-436`) — MN-08.

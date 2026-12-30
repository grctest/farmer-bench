# Gate 6 — Observable and actionable

## Verdict

**Partially functional.** The state reads disclose cause, severity and affected ids; `enablingTool` is present on the main recovery alerts but missing on several conditions (F-12), and no winter-risk alert fires. One readout (`sitingHazardFactor`) is only set after the first tick.

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `get_apiary_quality` (`foundation.ts#apiaryQuality`), `manage_bees action=inspect` (with `forageReadoutFor` projection), `get_bee_treatment_guard`, `get_food_safety_status`, `get_observation` (alerts). |
| Registration / availability | All reads admitted unconditionally in every phase. |
| Handler | `apiaryQuality`; `forageReadoutFor`; `apiaryAlerts`; `apiaryStorageAlerts`; `get_bee_treatment_guard`. |
| Engine mutation | None (read-only) except `withDerivedApiaryStanding` re-writes standing on the Night tick. |
| Scheduler / Night caller | `apiaryAlerts` merged into observation (`observe-views.ts`), `apiaryStorageAlerts` merged at `observe-alerts.ts:3432`. |
| Persisted state | Reads `miteLevel`, `honeyWithdrawalUntilTick`, `smokeTaintPct`, `forageDearthTicks`, `beeFeedTicksRemaining`, `queenStatus`, `honeyGrade`, `buyerStanding`, `apiaryContracts`. |
| Observation / alert | `apiary:dead`, `apiary:health` (<50), `apiary:mite` (threshold/5, severe at `WINTER_RISK_MITE_THRESHOLD` or high brood season), `apiary:smoke`, `apiary:siting`, `apiary:queen`, `apiary:feed` (<56 ticks), `apiary:withdrawal`, `apiary:starvation` (>28 dearth ticks), `apiary:split`; `apiary_taint`, `apiary_hold`; `get_apiary_quality.winterRisk`, `splitReady/splitBlockers`, `miteDynamics`. |
| Recovery action | `enablingTool`: water → `manage_bees action=water`; mite → `manage_bees action=treat`; starvation → `manage_bees action=feed`; split → `manage_bees action=split`; `get_bee_treatment_guard` names harvest/feed/treat. Missing for smoke (only `requires`), siting (only `requires`), queen, feed, withdrawal. |
| Buyer / disposal gate | `get_apiary_quality` publishes `honeyWithdrawalActive`, `storedGrade`, `healthPct`; the sale path re-checks `apiarySaleBlocked` and `buyerChannelGate` so a missed read does not unblock a held lot. |
| Ledger / NAV settlement | Not applicable (read path); `honeyGradeCents` displays the book adjustment that `computeNav` applies. |
| Exact source symbols | `foundation.ts#apiaryQuality`; `registry-livestock-bees.ts#forageReadoutFor`; `bees.ts#apiaryAlerts`; `observe-alerts.ts#apiaryStorageAlerts`; `tools/livestock/bees.ts#get_bee_treatment_guard`; `apiary-quality.ts#apiaryObservationProjection`. |
| Evidence class | `source-verified`. No runtime probe. |

## Earliest actionable observation

| Condition | First readout |
|---|---|
| Starvation/winter feed | `apiary:feed` when `beeFeedTicksRemaining < 56`; `apiary:starvation` after 28 dearth ticks |
| Mites above gate | `apiary:mite` when `miteLevel > 0.1` (threshold/5), escalated above 0.25 / high brood season |
| Queen failure | `apiary:queen` in `apiaryAlerts`; `get_apiary_quality.queenStatus` |
| Dearth | `get_apiary_quality.forageDearthTicks` / `forageDearth`; `apiary:starvation` after grace |
| Spray drift | `get_apiary_quality.driftExposureFactor`; `state.notices` `BEEKEEPER_FALLOUT` |
| Smoke taint | `apiary:smoke` ≥ 55% taint; `apiary_taint` grade row at any persisted taint |
| Weak colony | `apiary:health` < 50; `get_apiary_quality.healthPct` |
| Winter risk | `get_apiary_quality.winterRisk` only (no alert) |

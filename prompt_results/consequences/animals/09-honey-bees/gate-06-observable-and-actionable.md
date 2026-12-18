# Gate 6 - Observable and actionable

Prompt `09-honey-bees` | Evidence: **source-verified** | Runtime: **not probed**

`get_apiary_quality`, `apiaryAlerts` and the sale gates must disclose cause, severity,
affected ids, deadline and the enabling tool in time to act.

## Trace tuple

- **Tool/action and schema**: `get_apiary_quality` (phase `*`), `get_bee_treatment_guard`
  (phase `*`), `get_food_safety_status`, `manage_bees action=inspect`.
- **Registration and availability predicate**: both read tools are always phase-admitted
  (`foundation.ts#foundationToolEntries`, `bees.ts#beesToolEntries`).
- **Handler**: `foundation.ts#apiaryQuality`;
  `registry-livestock-bees.ts#manageBees` (`inspect` branch).
- **Engine mutation**: none (read-only).
- **Scheduler/Night caller**: `apiaryAlerts`/`apiaryStorageAlerts` are projected from persisted
  state in `observe-views.ts` and `observe-alerts.ts`.
- **Persisted state read**: `state.apiary[]`, `apiaryContracts`, `apiarySeams`, neighbours.
- **Observation/alert**: `apiaryAlerts` (`apiary:bloom`, `:dead`, `:water`, `:health`,
  `:mite`, `:smoke`, `:siting`, `:queen`, `:feed`, `:withdrawal`, `:starvation`, `:split`);
  `apiaryStorageAlerts` (`apiary_taint:*`, `apiary_hold:*`); `get_apiary_quality` fields
  (`splitReady`, `splitBlockers`, `winterRisk`, `miteDynamics`, `forageDearthTicks`,
  `honeyWithdrawalActive`, `waterStressed`, `geographyBasis`, `storedGrade`, `storageLossPct`).
- **Recovery action**: named in the alert or gate.
- **Buyer/disposal gate**: `honeyTradeBlocked`, `buyerChannelGate`, hive sale codes.
- **Ledger/NAV settlement**: none for reads.
- **Exact source symbols**: `bees.ts#apiaryAlerts`, `#deriveWinterRisk`;
  `apiary-quality.ts#apiaryObservationProjection`;
  `observe-alerts.ts#apiaryStorageAlerts`; `foundation.ts#apiaryQuality`.
- **Evidence class**: source-verified.

## Earliest actionable observation

| Failure | Earliest disclosure | Enabling tool | Deadline shown |
|---|---|---|---|
| Mites above watch | `apiary:mite` at `miteLevel > 0.1` (threshold/5), severity high past 0.25 or warm season | `manage_bees action=treat` (resolves) | names the 50% gate, no date |
| Mites above damage gate | `get_apiary_quality.miteDynamics.treatmentWindowOpen` at > 0.3 with no withdrawal | `manage_bees action=treat` | none |
| Starvation/dearth | `apiary:starvation` after 28 dearth ticks; `apiary:feed` at feed ETA < 56 ticks | `manage_bees action=feed` (resolves) | ETA ticks |
| Colony death | `apiary:dead` | **none** (no enabling tool; message only) | none |
| Low health | `apiary:health` below 50 | **none** | none |
| Queen failure | `apiary:queen` (high) | **none** on the alert; message names `manage_bees action:requeen` | none |
| Smoke taint | `apiary:smoke` at onset 55 | **none** on the alert; message names storage | none |
| Hazardous siting | `apiary:siting` | **none** on the alert; `requires` names reposition | none |
| Water stress | `apiary:water` | `manage_bees action=water` (resolves) | none |
| Withdrawal hold | `apiary:withdrawal`; `apiary_hold:*` countdown; `get_bee_treatment_guard.withdrawalDaysRemaining` | `manage_bees action=harvest` after clearance | ticks remaining |
| Split ready | `apiary:split` | `manage_bees action=split` (resolves) | none |
| Winter risk | `get_apiary_quality.winterRisk` only | none | none |
| Honey lot sale block (traceability) | only on the sale attempt (`TRACEABILITY_INCOMPLETE`) | `manage_livestock action:inspect` (does not fix) | none |

## Findings against this gate

- **Several high-severity alerts carry no `enablingTool`** (`apiary:dead`, `:health`,
  `:queen`, `:smoke`, `:siting`, `:feed`, `:withdrawal`). The message names the action, but a
  text-only agent has no structured hint; the enabling-tool gate ratchet treats these as debt.
- **No winter-risk alert**: `deriveWinterRisk` is published only in the apiary read/detail,
  not as an alert or deadline before the day-365 loss.
- **No lot-level traceability disclosure**: the agent learns that harvested honey cannot be
  sold only when the sale is refused; nothing on the apiary or lot read says the lot lacks
  origin.
- Withdrawal is disclosed as a tick countdown, not as a `DeadlineObservation`, so the
  observation deadline wall does not carry it.
- Cause, severity and affected colony ids are otherwise explicit, and the mite/dearth/water/
  split hints resolve to registered tools.

Result: **PASS with caveats** - the main risks are observable and the key hints resolve, but
several high-severity alerts lack enabling tools and winter risk / lot traceability are not
proactively disclosed.

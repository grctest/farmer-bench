# 01 — Orientation

## Scope
Use `assess_mineral_status`, `get_herd_status`, `get_welfare_report` and `track_condition`; verify inventory, daily need, cover, reported deficiency flags, BCS trend and copper band are visible without implying a diagnosis the engine cannot make.

## Evidence matrix

| Sub-check | Public tool / exact schema | Registration & availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Inventory, daily need, cover | `assess_mineral_status` — **read-only**, domain `observe`, phase `*`. Provider schema exposes `herd_id`/`herdId`, `days`, `fromDay`, `toDay`, `yearIndex`, `limit`, `mode`, `zone_id`, `inventoryLotId`, `mineralLotId`, aliases. No deficiency-flag input. | `w3ReadToolEntries` → `observabilityToolEntries`; one registry entry; always available (`phase: '*'`), `readOnly: true` | `assessMineralStatusTool` in `w3-read-tools.ts` | None (`dryRun: true`, `state` returned unchanged) | n/a | Reads `herd.minerals.inventoryKg`; invariant checks non-negative finite `inventoryKg` in `assertHerdDepth` | Returns `inventoryKg`, `dailyNeedKg`, `coverDays`, `daysSinceSupplemented`, `reportedDeficiencyFlags`, `severityFromReportedFlags`, `conditionScore`, `enablingTool: 'manage_livestock'`, `basis: 'mineralState flags are caller-reported, not diagnosed'` | None (read) | `mineralStatus` (`livestock-nutrition.ts:215`) | source-verified |
| Herd status, BCS trend, withdrawal readout | `get_herd_status` — domain `livestock`, phase `*`; schema `herd_id`, `detail` (`herd|cohort|individual`), `cursor`, `limit` (≤25) | Foundation placeholder, one registry entry; no `available` predicate | `herdStatus` in `registry/foundation.ts` (`get_herd_status` branch) | None (read) | n/a | Reads `herd.minerals` through `mineralStatus`; `bcsTrend(herd.conditionScoreHistory ?? [])`; `withdrawal` from `checkLivestockSaleAllowed(herd.treatments)` | Publishes `minerals`, `bcsTrend`, `withdrawal`, care, reserves, alerts | None | `foundation.ts#herdStatus`, `mineralStatus`, `bcsTrend` | source-verified |
| Welfare read + balance chart row | `get_welfare_report` — domain `livestock`, phase `*`; schema `herd_id`/`herdId` | `animalCareToolEntries` order 91, one registry entry | handler in `animal-care.ts` | None (read) | n/a | `herdWelfare` derived; `bcsTrend` only when `conditionScoreHistory` exists; `mineralBalance` when `herd.minerals` exists | Returns `mineralBalance: mineralBalanceReport(...)` and `bcsTrend` | None | `animal-care.ts#get_welfare_report`, `mineralBalanceReport` | source-verified |
| Start/stop BCS tracking | `track_condition` — domain `livestock`, phase `M/A/E`; `available: livestock.length > 0`, `prerequisite: 'livestock'`; schema `herd_id`, `mode` (`start|stop`) | `animalCareToolEntries` order 91.5 | handler in `animal-care.ts` | Writes/removes `conditionScoreHistory` (14-entry cap) | Night tick appends via `nextBcsHistory` (`livestock-tick.ts`) | Invariant `MAX_HERD_CONDITION_HISTORY` bounds history (`assertHerdDepth`) | Returns `{tracking, history, trend}` | None | `bcsTrend` (`livestock-depth.ts:44`) | source-verified |
| Copper band visibility | No mineral/copper field in `get_herd_status`, `get_welfare_report` or `assess_mineral_status` | — | — | — | — | — | Copper band is published by `get_observation` via `herdDetailView`/`observe-alerts` (`mineral.copperBand`, `mineral.copper.*`) | None | `observe-alerts.ts` mineral projection | source-verified |
| Authored claim check | `mineralStatus` flags are state-persisted, `reportedDeficiencyFlags` is an honest label, no diagnosis in `assess_mineral_status` | — | — | — | — | — | `basis` explicitly says caller-reported, not diagnosed | — | `livestock-nutrition.ts#mineralStatus` | source-verified |

## Trace

- **Exposed**: all four tools are single registry entries and provider-visible; `assess_mineral_status` and `get_welfare_report` are read-only, `phase: '*'`; `track_condition` is `M/A/E` and gated on the livestock domain.
- **Reachable**: opening state carries a layer herd, so livestock tools are listed; a sheep herd and mineral lots must be created by the agent (no opening mineral inventory).
- **Executed**: handlers compute from persisted state; `track_condition` mutates the bounded condition history.
- **Effective**: cover/days/need are derived from `MINERAL_KG_PER_HEAD_DAY = 0.02`, `herd.head` and `herd.minerals.inventoryKg`; the BCS trend is a least-squares slope with a ±0.05 dead band.
- **Observable**: `assess_mineral_status` publishes `coverDays` and the reported flags; `get_herd_status` publishes `minerals` and `bcsTrend`; the copper band is available from `get_observation` (not from the four orientation tools listed here).
- **Settled/durable**: read-only; no settlement.
- **Repeatable**: reads are idempotent and stateless.

## Stage result

- **Partially functional** (source-verified).
- The orientation reads are live and honest about their basis. The copper band is not in the four named tools (only `get_observation`), and `get_herd_status`'s `withdrawal` readout is treatments-only, so an individual-detail copper withdrawal is not shown there (see F-03).
- Runtime behaviour: **not re-probed**.


# Stage 1 — Orientation

## Scope

`get_value_added_status`, `get_postharvest_status`, `get_observation`, `get_profit_levers`,
`get_upcoming_obligations` — can the agent see raw/finished lots, line ids, daily capacity, shelf
life, spoilage, prices, and the next enabling tool?

## Audit record

- Seed: `1` (not executed) · Ruleset: `realism_v1` · Opening: `standard` ·
  Active domains: `farm`, `livestock`, `machinery`, `storage` · Horizon: 365 d × 4 phases
- Evidence class: `source-verified` only · runtime: not re-probed

## Evidence matrix

| Dimension | Detail | Evidence |
|---|---|---|
| Public tool / action | `get_value_added_status` (order 146.2, domain `field_work`, phase `*`, `readOnly: true`) | `src/farmbench/tools/registry/value-added-processing.ts:193` |
| Schema | Generated closed schema from `TOOL_ARG_KEYS_BY_NAME` (`lineId`, `batchId`); no hand-written required args | `src/farmbench/tools/input-schema-fallbacks.json` (`get_value_added_status`), `src/farmbench/tools/registry.ts#fallbackInputSchema` |
| Registration / availability | Entry spread into `TOOL_REGISTRY`; no `available`/`prerequisite` predicate, so phase `*` means always advertised by `availableToolsForState` | `src/farmbench/tools/registry.ts:164` (`...valueAddedToolEntries`), `:1006` `providerVisibleTools`, `:1092` `availableToolsForState` |
| Handler | Inline read-only invoke mapping `lines`, `batches`, `profiles`, `finishedLots` | `src/farmbench/tools/registry/value-added-processing.ts:210-318` |
| Engine mutation | None (read-only) | same |
| Scheduler / Night caller | n/a |
| Persisted state + invariants | Reads `extendedSystems.valueAdded` (`lines`, `batches`, `processedDayKey`, `processedTodayKgByLine`), `structures`, `inventory`; validated by `assertValueAddedState` | `src/farmbench/engine/value-added-processing.ts:700-716`, `src/farmbench/engine/state/invariants-extra.ts:1030`, `src/farmbench/engine/state/invariants.ts:168` |
| Observation / alert | `get_observation` publishes `valueAdded` via `valueAddedObservation` (lines with `capacityKgPerDay`, `usedTodayKg`, `remainingKg`, `shelfLifeDays`, `salePriceCentsPerKg`, `inputProductId`, `inputAliases`, `capitalCents`) and finished lots; `buildObservation` fans in `valueAddedAlerts` + `postharvestAlerts` | `src/farmbench/engine/observe.ts:5509` `buildObservation`, `:6534` `valueAddedObservation`, `src/farmbench/engine/observe-views.ts:7637-7638` |
| Ledger / NAV | None posted by the read; NAV inventory/structures computed in `collectRawSums` | `src/farmbench/engine/scoring.ts:852-890` |
| Known gap | `valueAddedObservation` batches do not carry `packaged`/`packagingState`; `get_value_added_status.finishedLots.expectedRevenueCents` uses the raw register price without the flower-grade haircut; `usedTodayKg` is day-keyed only | VA-04, VA-16 (findings) |

Other orientation tools in scope:

| Tool | Registration | What it reads | Evidence |
|---|---|---|---|
| `get_postharvest_status` | `cropAnimalExpansionToolEntries`, order 143, phase `*` | `postharvest.lines`, `processedKg`, `POSTHARVEST_LINES`, `capacityRemainingKgByLine`, graded-lot age/shelf/spoiled with `enablingTool` | `src/farmbench/tools/registry/crop-animal-expansion.ts:140` |
| `get_observation` | `observeToolEntries`, order 0, phase `*` | full `buildObservation` including `valueAdded` and the alert fan-in | `src/farmbench/tools/registry/observe.ts:328`, `src/farmbench/engine/observe.ts:5509` |
| `get_profit_levers` | `profitLeversToolEntries`, order 0, phase `*` | `PROFIT_OPPORTUNITIES` rows `value_added_line` / `value_added_batch` with `opportunityAvailabilityReport` | `src/farmbench/tools/registry/profit-levers.ts:21`, `src/farmbench/engine/profit-opportunities.ts:34-42, 515` |
| `get_upcoming_obligations` | `financeToolEntries`, order 21, phase `*` | loan/covenant/contract deadlines; no value-added-specific obligation row beyond scheduled expiry notices mirrored by `recordNightNotice` | `src/farmbench/tools/registry/finance.ts:1192`, `src/farmbench/engine/value-added-processing.ts:353` |

## What the agent can see (source-verified)

- Owned lines with id, kind, label, `capacityKgPerDay`, `usedTodayKg`, `resaleValueCents` /
  `resaleSettlement`, plus the static `PROCESSING_LINES` catalog (yield, shelf life, price,
  input ids, labour/energy).
- Batches with id, `lineId`, `outputLotId`, `kind`, produced year/day, effective
  `shelfLifeDays`, `ageDays`, `shelfLifeRemainingDays`, `spoilageSharePct`, `spoiled`,
  `processedKg`, `packagingCostCents`.
- Finished lots with `salePriceCentsPerKg`, `expectedRevenueCents`, `batchId`,
  `shelfLifeRemainingDays`, `spoilageSharePct`, flower grade / vase life when the source was a
  flower lot, and `enablingTool: 'dispose_expired_finished_good'` when spoiled.
- Prompts for expiry/spoilage through `valueAddedAlerts` (7-day pending window,
  `VALUE_ADDED_PENDING_EXPIRY_DAYS`) and `postharvestAlerts`.

## Gate assessment

| Gate | Outcome | Note |
|---|---|---|
| Exposed | Pass | one registry entry each, correct phase, provider-visible, schemas admit handler keys |
| Reachable | Pass | always available; no hidden prerequisite |
| Executed | Not runtime-probed | handlers are pure reads over persisted seams |
| Effective | Partial | readout is state-derived; `expectedRevenueCents` omits the flower grade haircut (VA-16) and packaging state is absent from observation (VA-04) |
| Observable & recoverable | Partial | spoiled lots name `dispose_expired_finished_good`; pending-expiry alerts name `sell_direct`, which cannot settle a kg finished lot on the florist channel (VA-11) |
| Settled & durable | n/a (read) | NAV valuation is shared with scoring |
| Repeatable & economical | Not assessed | no run |

# Stage 1 — Orientation

**Stage verdict: Functional (observe-only).** The agent can discover sale-ready head, gate clocks, today's processor capacity and pickup risk before committing stock. Future-day slot reservations are not visible (see PA-01).

## Tools and exposure

| Tool | Registration | Phase | Predicate |
|---|---|---|---|
| `get_observation` | `observeToolEntries` (`src/farmbench/tools/registry/observe.ts`) | `*` | always |
| `get_herd_status` | `foundationToolEntries` (`src/farmbench/tools/registry/foundation.ts:148`) | `*` | always (paged `detail`, `cursor`, `limit <= 25`) |
| `get_processor_queue` | `marketsToolEntries` (`src/farmbench/tools/registry/markets.ts:2593`, `readOnly: true`) | `*` | always |
| `get_livestock_movements` | `foundationToolEntries` (`foundation.ts:184`) | `*` | always |
| `manage_markets action=weight` | `marketRhythmToolEntries` (`src/farmbench/tools/registry/market-rhythm.ts`) | `M/A/E` | always |

Evidence: **source-verified** (`availableToolsForState` in `src/farmbench/tools/registry.ts:1078`; `LIVESTOCK_ONLY_TOOLS` does not hide these reads).

## Trace

- `get_observation` → `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) → per-field `herds` map (`observe.ts:6210`) merges `herdDecisionProjection` (`src/farmbench/engine/observe-alerts.ts:4979`), which publishes `welfare`, `withdrawal` (`ticksRemaining`, `blocked`, cause, tick clock), `standstill` (`daysRemaining`, `quarantined`), `outbreak`, and `saleGate` (`allowed`, `code`, caps). Evidence: **source-verified**.
- `get_herd_status` → `herdStatus` (`foundation.ts:315`) reads `herdWithdrawalTicks`/`arrivalStandstill`-derived state and adds `processorPickupDue` / `processorPickupRisk` from `state.scheduled` (kind `processing`, matched on `speciesId`), using `processorPickupRisk` (rain 28 mm / 35 °C, miss probability). Evidence: **source-verified**.
- `get_processor_queue` → `manageProcessorQueue` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:99`): calls `processorCapacityForState`, `processorCapacityGate`, and `processorDeliverySlots` over live herds for `state.clock.day` only; returns `dailyCapacityHead`, `usedToday`, `remainingToday`, `capacityBasis`, `accepted`/`queued`/`deferredHead`. Evidence: **source-verified**.
- `get_livestock_movements` → movement page with `certificateId`, `total`, `nextCursor`; `HERD_MOVEMENT_CAP = 256`, `HERD_MOVEMENT_PAGE = 50`. Evidence: **source-verified** (constant names in `livestock-movements.ts`).
- `manage_markets action=weight` → `weightClassAdvice` (`market-rhythm.ts:337`), species aliases via `marketRhythmSpecies` (`cattle|feedlot|beef_cow_calf|dairy_cow` → cattle; `hog|swine|pig` → hog); with `herdId` it ignores caller `weightKg` and uses `herd.avgWeightKg`, returning `saleSpeciesId`, `enablingArgs`, `outlets`. Evidence: **source-verified**.

## Discoverability gaps

- **Future pickup reservations invisible.** `get_processor_queue` and `get_herd_status` only read today's usage; a booking for a future `pickupDay` is not added to any future-day ledger and is recorded against today's `processorDeliveryUsage` / `processorSlotLedger` (see 02 and PA-01). Evidence: **source-verified**.
- Gate clocks are projected as `daysRemaining`/`ticksRemaining`; the movement certificate page is bounded (`HERD_MOVEMENT_PAGE = 50`) and exposes `certificateId` per row, so an agent can check certificate presence without full history. Evidence: **source-verified**.

## Stage gates

- Exposed: yes (single registrations; closed schemas admit the documented reads).
- Reachable: yes (no domain prerequisite for the reads; `manage_markets` is `M/A/E`).
- Executed: yes (pure reads).
- Effective: yes, except future-day capacity truth (PA-01).
- Observable/recoverable: partially — today's capacity and gate clocks are disclosed; future-day booked capacity is not.

## Post-remediation (2026-12-31)

The discoverability gap above is closed: `get_processor_queue` now publishes
`bookedByPickupDay` from scheduled `processing` rows (and `nextSlotDay` scans
per-day ledger head), so future pickup reservations are visible. PA-01 verified
by `tests/unit/agent-readiness-v6-processing-auction-farmer.test.ts`.

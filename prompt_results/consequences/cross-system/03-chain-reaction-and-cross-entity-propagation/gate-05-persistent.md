# Gate 5 — Persistent

Origin and propagated stamps must survive their documented ticks, phases and crop years.

## Evidence class

`source-verified`. No dispatcher probe was run.

## Trace tuple

| Component | Source |
|---|---|
| Public tools | All mutation tools from Gate 2, plus tick consumers (`end_phase`, `end_day`) |
| Registration/availability | `TOOL_REGISTRY` + `availableToolsForState` |
| Handler | No special handler: persistence is the canonical `FarmState` written by the dispatcher (`invokeBatch`/`invokeTool`), snapshotted by `persistence/snapshot-storage.ts` |
| Engine mutation | `advanceHerdDisease` (Night), `advanceWetHoldingClocks` (Night), `createMachinerySystem`, `advanceOwnerWellbeing`, `labor-system` daily cycle, `finance-system` Night passes |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick`, `finance-system.ts#createFinanceSystem`, `livestock-tick.ts#advanceHerdForTick`, `market-system.ts`, `machinery-system.ts` |
| Persisted state | `FarmState` core fields and optional extended seams (canonical JSON omits absent keys) |
| Observation/alert | `buildObservation` reads the persisted state; no hidden counters |
| Recovery action | same as Gates 2/7 |
| Buyer/disposal gate | same as Gate 4 |
| Ledger/NAV settlement | `postLedgerEntry`/`postOnceKeyedLedgerEntry`; `computeNav` |
| Exact symbols / evidence | see below — `source-verified` |

## Survival assertions

| Stamp | Written by | Survives tick / phase | Survives crop year |
|---|---|---|---|
| `HerdState.disease` (`daysRemaining`, `quarantined`, `severity`, `withinHerdPrevalencePct`) | `advanceHerdDisease` (Night), `orderStandstill` | Yes; `daysRemaining` decrements once per Night; cleared only when `<=0` | Yes — absolute ordinals (`yearIndex * 365 + day`) are used for quarantine; disease is decremented by Night, not reset by year |
| `HerdState.quarantineUntilDay` | `quarantine_herd` | Yes — compared with `yearIndex * 365 + day` | Yes — absolute day, so a quarantine set near day 364 blocks into the next year |
| `HerdState.milkHoldUntilTick` | `applyDairyHpaiMilkHold` / `orderStandstill` | Yes — ticks are monotonic | Yes |
| `HerdState.treatments` withdrawal | `treat` handler | Yes — `startedTick + withdrawalTicks` compared against `clock.ticks` | Yes |
| `healthEpisodes` | `appendMaterialVectorEpisode` | Yes (`state.healthEpisodes`, canonical) | Yes, until rolled off at `FOUNDATION_BOUNDS.maxHealthEpisodes = 64`; **no `endedYearIndex`/`endedDay` writer** |
| `materialVectorEpisodeIds` | `advanceHerdForTick` Night stamp, `transferMaterialVectorExposure` | Yes | Yes; bounded to 8; freshness check uses parsed ordinal |
| `wetHoldingHours`/`wetHoldingLimitHours` | harvest settlement, `advanceWetHoldingClocks` | Yes; hours only grow (no reset except `dryGrainLot`) | Yes — stays on the inventory lot |
| `storageQuality.storageLossPct` | Night shrink / `advanceStoredCropQuality` | Yes; clamped `[0,0.95]`; `dryGrainLot` resets on real moisture removal | Yes |
| `MachineState.condition`/`outOfService`/`readyTick`/`engineHours` | `applyMachineWear`, breakdown roll, `repair_machine` | Yes | Yes; `engineHours`/resale persist |
| `WorkOrderState.status` (paused) + `pausedYearIndex`/`pausedDay` | `pauseWorkOrder` in machinery/scheduler | Yes; `pausedDays` computed across the year boundary | Yes; `autoResumeDecision`/Night cancel uses absolute days (`absoluteDueDay`) |
| `FieldState.burstUntilDay` | `applyBurstToField` (Night) | Yes | Yes; clear only via `repair_burst_pipe`/`clearBurstFromField` |
| Water right `expiresYearIndex` / `usedMl` | `acquireWaterRight`, irrigation settlement | Yes | Yes; `ensureFieldWater` refuses an expired right |
| `FieldState.soil.waterMm` / soil nutrient pools | `updateSoil`, irrigation | Yes | Yes; crop-year rollover uses `soil` state in the field |
| `NeighbourState.standing` / `complaints` | `recordNeighbourComplaint`, `respond_to_complaint`, `mirrorNeighbourStanding` | Yes | Yes; standing persists (`invariants-standing-reload` re-checks the multiplier) |
| `WorkerState.injury`/`illness`/`fatigue` | Night labour cycle | Yes; `daysRemaining` decrements at Night | Yes; `timeOffDays` |
| `wellbeing.fatigue`/`sleepDebt` | `advanceOwnerWellbeing` | Yes | Yes |
| Ledger + once-keys | `postLedgerEntry`/`postOnceKeyedLedgerEntry` | Yes; `POST-` sequence is monotonic | Yes; `hasLedgerOnceKey` survives read/replay |

## Boundary checks (source)

- `quarantineHerd` uses `state.clock.yearIndex * 365 + state.clock.day` for its
  `quarantineUntilDay`, and `livestockSaleGate` compares the same ordinal.
- `arrivalStandstill` and `pausedDays` use `absoluteDay`/`absoluteRunDay`, so year rollover
  does not shorten a window.
- `advanceHerdDisease` clears disease when `daysRemaining <= 0`; it does not reset a
  persistent disease at a year boundary.
- `advanceWetHoldingClocks` advances by `elapsedHours` and never resets on its own.

## Gaps

- `HealthEpisodeState.endedYearIndex`/`endedDay` are declared
  (`state/foundation-seams.ts`) but never written anywhere in `src/`. `activeMaterialVectorEpisode`
  treats missing ends as active indefinitely; this is persistence without closure.
- No `HerdState.disease` writer stamps a `HealthEpisodeState` (episode is material-vector
  only).

## Tool schema notes

- Persistence is introduced by the same closed tool schemas as Gates 2/4; no separate
  persistence tool exists. The dispatcher commits the replacement `FarmState` returned by
  the handler after validation and idempotency.

## Verdict

**Partially functional** — all primary carriers survive ticks, phases and crop-year
rollover; the material-vector health episode has no closed lifetime.

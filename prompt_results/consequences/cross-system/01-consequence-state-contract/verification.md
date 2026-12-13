# Verification

## Method

Source-only audit of the current checkout (`/workspace/farmer-bench`, git HEAD `688b1b415` at audit time). No test, lint, typecheck, `lat check`, dispatcher probe or live provider was run. Every statement below is source-verified or committed-artifact; no runtime claim is made.

## Authorized probe evidence

None. No fixed-seed public-dispatcher probe was authorized for this batch, so runtime behaviour is **not re-probed** and is marked so wherever it would otherwise be implied.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Contract anchors exist | `grep` for exported symbols in `src/farmbench` | All present: `HerdState`, `FieldState`, `InventoryLotState`, `HealthEpisodeState`, `NoticeState`, `lotConsumptionBlock`, `livestockSaleGate`, `effectiveGradeForLot`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `namedDeadlines`, `noticeEnablingTool`, `herdDecisionProjection`, `assertStateInvariants`, `assertFieldChemicalState`, `writeSnapshotImpl`, `parseSnapshotRow` |
| Cause identity has writers and readers | `grep` per field | `InventoryLotState.sourceHerdId`/`origin` written at harvest/processing and read by `food-safety.ts:112`; `HealthEpisodeState.herdId`/`materialLotId` written by `livestock-movements.ts` and read by the sale gate; `HerdState.movements` written by movement tools and read by `persistedZoneDistanceMiles` |
| Progression is bounded | read helpers plus invariant hub | `assertFieldChemicalState` bounds soil pressures 0..1; `assertLivestock` bounds `healthPct` 0..100; `advanceWetHoldingClocks` rejects non-finite growth |
| Persistence stamps are absolute | read state seams | `NoticeState.yearIndex`, `FieldState.serviceCreditPostedYearIndex`, `InventoryLotState.heatDamageApplied`, `HealthEpisodeState.startedYearIndex`, `InventoryLotState.lotHoldUntilTick` |
| Buyer gates share authority | `grep` call sites | `lotConsumptionBlock` at `markets-tool-sell-spot.ts:420`, `market-channels.ts:893`, `markets.ts:737`, `insurance.ts:114` (via shared outlet), `community.ts:294,423`, `dairy-operations.ts:945`, `market-system.ts:1540` (grade/hold/quarantine) |
| Caller attestation is ignored | read constants | `CALLER_ATTESTATION_ARG_KEYS` (`tool-validation.ts:77-99`) covers grade/moisture/health/price; `callerAttestationIgnoredArgs` (`:102-105`) echoes |
| Ledger posts once | read `postLedgerEntry` | Closed-period throw, balanced-entry check, monotone `POST-<n>` id, `onceKey` short-circuit |
| Snapshot digest binds state | read `snapshot-storage.ts` | `writeSnapshotImpl` hashes canonical state/ledger/events; `parseSnapshotRow` recomputes and rejects mismatch |
| Deterministic ordering | read `tick.ts` | `CANONICAL_SYSTEM_ORDER` fixed; `assertSameSystemSet` rejects subset/extra; duplicate/out-of-order rejected |
| Implementation-map docs | directory listing of `lat.md/` | `tool-catalog.md`, `tool-plumbing.md`, `tools.md` exist; `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` absent (F5) |
| Caller distance field call sites | `grep -rn distanceToInfectedPremisesMiles src tests` | Interface (`livestock-sale-gate.ts:290`) and precedence use (`:610`); no production caller; tests only under `tests/unit/entity-readiness/` |
| Care ring bound | read `care.ts` | `MAX_CARE_TASK_RECORDS = 20` (`:169`), slice (`:579`), guards (`:480`, `:500`) |

## Replay and year-boundary assertions (source-derived, not executed)

- Seeds 2/3: deterministic system order plus seeded draws imply the same state graph; no replay was run.
- 730 days: absolute day/year ordinals (`DAYS_PER_CROP_YEAR` arithmetic in `daysUntilYearDay`, `absoluteRunDay`) keep deadlines and stamps meaningful across the second year; no replay was run.
- `realism_v1` zone/grid seams were not exercised; the contract audit treats them as optional extensions validated by `invariants-advanced-systems.ts`.

## Explicit non-re-probed statements

- No dispatcher call, no tool invocation and no provider call was made.
- No test suite, lint, typecheck or `lat check` was run (batch rules).
- Findings F1–F5 are static source findings; their runtime impact (e.g. an actual double cash post through the care ring) is inferred from code, not observed.
- The economic results are source conclusions from the ledger/NAV fold, not measured run outcomes.

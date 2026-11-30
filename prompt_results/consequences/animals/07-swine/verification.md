# Verification — swine

## Runtime limits

No runtime probe, dispatcher call, test, lint, typecheck, `lat check`, full check chain or provider was run. No authorized fixed-seed public-dispatcher probe exists in this audit, so no call list or hash is recorded. All conclusions below are source-derived from the current `src/` tree and shipped catalogs; economic viability and actual NAV figures remain unverified.

## Source-derived checks performed

- Confirmed catalog identity: `src/farmbench/catalog/data/animals/animals.json` id `swine`, housing `confinement`, feeds `cattle-grain`/`soy-meal`/`fodder-roots`/`mineral-mix`, products `pork`/`piglet`/`manure`, `purchase_age_days: 180`, `units: "0-100 (0-8 sows)"`, and facilities `facility_swine_finisher_small`, `_commercial`, `facility_swine_nursery_standard`.
- Confirmed every cited `src/...#symbol` is a real export or a real file-local const: registry/dispatcher (`TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `toolsForPhase`, `findTool`, `toolViewFor`, `invokeTool` in `runner/dispatcher.ts`), engine handlers, culture/ration helpers, compliance, sale gate, processing, ledger and scoring.
- Confirmed alias normalization `pig`/`hog`/`swine_finish` → `swine` and `dog` → `guardian_dog` in `src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES`, reached through `canonicalSpeciesId` in `buyLivestock`.
- Confirmed `buyLivestock` rejects `speciesId: 'bees'` with `USE_APIARY_TOOL` and enforces species caps before any state or ledger mutation.
- Traced all cited helpers to live callers: `advanceHerdDisease`, `settleMortality`, `advanceHerdGestation`, `evaluateRation`, `rationSwitchPenalty`, `assessBunkSpace`, `sizeWater`, `heatFactorForHerd`, `assessColdWetNewborn`, `assessCreepZone`, `cullPriceCurve`, `penManureKgPerDay`, `penManureZoneSpread`, `applyPenManureZoneSpread`, `sweepMmpDeadlines`, `recordViolation`, `livestockSaleGate`, `processorDeliveryAcceptance`, `cullSettlementCents`, `auctionSale`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`.
- Recorded helper-only seams: `herdRationStatus` (no caller), `divergentHerdCapacitySpecies` (build-time assertion, explicitly no gameplay caller), `ClosedAnimalIdSchema` (non-exported alias).
- Recalled observation wiring: `careStatus` → `get_herd_status` via `foundationToolEntries`; `speciesChoreAlerts`/`predationAlerts`/`apiaryAlerts` → `buildObservationTail` → `buildObservation`; sale-gate codes carry `livestockSaleEnablingTool`.

## Year-boundary and replay assertions (source-based only)

- `advancePhase` maps the last phase of day 365 to `{ yearIndex: yearIndex + 1, day: 1, phase: 'morning', ticks: ticks + 1 }` and does not clear `state.livestock`, `state.ledger`, `state.extendedSystems` or `state.apiary` in the audited path.
- `clockOrdinal` uses `yearIndex * 365 + day`, so `daysSinceFed`/`daysSinceWater` and `guardianWalk`-style stamps remain absolute across years.
- `withdrawalTicksRemaining = max(0, start + withdrawal - currentTick)` continues across rollover; `vaccinateHerd` retains five one-year dated records.
- `HERD_MOVEMENT_CAP = 256` keeps the earliest purchase row so `ARRIVAL_STANDSTILL_DAYS = 6` remains provable next year; a new gilt is a new persisted `HerdState.id`, not a laundering of the old id.
- `assertLedgerBalanced`, `reconcileNavBreakdown` and `assertNavBreakdownReconciles` are the replay-consistency guards; source inspection shows no per-year ledger reset.
- These are structural assertions from code text, not observed run results.

## Seed and ruleset identity

Recorded as seed `1` (plus `2`, `3`), `standard` ruleset, `full` observability, `herd` detail, `baseline` perturbation, `standard` difficulty, `pragmatist` stance, 365-day horizon with a 730-day carry-over note. No seed was executed, so no run hash, NAV or terminal-state artifact is claimed.

## What remains unverified

- Whether a dispatched `standard` run on seeds 1–3 actually reaches the overstock/starve/disease/manure states via public tools (no probe).
- Actual cash, receivables, liability, NAV and profitability figures, and the published reference-year agreement.
- Runtime idempotence of duplicate completions and replay beyond the structural guards named above.
- Runtime behavior of `realism_v1`-gated seams (not probed and not required for the cited standard-path findings).
- Any economic comparison between careful and neglectful swine strategies; source arithmetic proves direction of effects only, not realized profit.

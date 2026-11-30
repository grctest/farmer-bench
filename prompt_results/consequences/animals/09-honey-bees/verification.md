# Verification — honey bees

## Runtime limits

No runtime probe, dispatcher call, test, lint, typecheck, `lat check`, full check chain or provider was run. No authorized fixed-seed public-dispatcher probe exists in this audit, so no call list or hash is recorded. All conclusions are source-derived from current `src/` and shipped catalogs; economic viability and realized NAV remain unverified.

## Source-derived checks performed

- Confirmed catalog identity in `src/farmbench/catalog/data/animals/animals.json`: `bees`, `units: "<=30 colonies"`, `housing: "apiary"`, `feed: ["sugar-syrup"]`, products `honey_extracted`/`pollination`.
- Confirmed apiary catalog values in `src/farmbench/catalog/data/apiary/apiary.json`: `max_colonies 30`, `hive_value_cents 25000`, starting health 80/population 20000/mite 0.1, `nectar_season_start_day 60`/`end_day 240`, `daily_mite_growth 0.001`, `mite_post_treatment_withdrawal_days 14`, `annual_queen_failure_probability 0.175`, `queenless_population_loss_per_week 0.075`, `requeening_recovery_days 25`.
- Confirmed `buyLivestock` returns `USE_APIARY_TOOL` for `bees`; colonies are created only by `manageBeesCore establish`, which checks catalog, cap 30, cash, allocates `B-<n>` via `allocateColonyId` and persists `apiaryColonyHighWater`.
- Confirmed `MITE_HEALTH_DEBIT_THRESHOLD = 0.5` in its own dependency-free module and its use in `updateColony` with `MITE_HEALTH_DEBIT_PER_TICK = 0.5` and +1 recovery.
- Confirmed queen failure and queenless loss draws in `createApiarySystem.run`, requeen recovery stamping in `manageBeesRequeue`, and `splitGate`/`deriveSplitReady` readiness rules.
- Confirmed `settleApiaryWinterAndStorage` autumn (`day === 365 && night`) and spring assessments, starvation debit, `winterFeedRationKg`, smoke taint mitigation/risk, `advanceHoneyStorage` and `apiaryStorageQuality`.
- Confirmed public bee actions in `apiaryToolEntries`/`manageBeesCore` and contract actions in `manageApiaryContracts`; `invokeApiaryTool` routes `offers/accept_contract/cancel_contract/inspect_contracts`.
- Confirmed `contractBloomSpray` derives from persisted `spray_field` work orders via `clockAtTick`.
- Confirmed observation: `get_apiary_quality` live via `foundationToolEntries` → `apiaryQuality`, plus `apiaryAlerts` → `buildObservationTail` → `buildObservation`; `apiaryObservationProjection` has no caller (BE-02).
- Confirmed grading/refusal: `honeyGradeFromHiveState`, `honeyGrade`, `buyerStanding`, `buyerChannelGate`, `driftExposureForPlacement`, `beekeeperFallout`, `honeyTradeBlocked` in both sale paths, caller grade/standing args ignored.
- Confirmed contract settlement: `POLLINATION_BOOKING_FEE_SHARE = 0.25`, `settlementKind` `delivery`/`booking`, `Number.isSafeInteger` guard, and `assertApiaryContracts` invariant.
- Confirmed no hive-resale/disposal handler (BE-01) and no apiary fire/spill mutation beyond live `wildfire_smoke` smoke-index input (BE-03).
- Confirmed settlement/NAV path `postLedgerEntry`/`assertLedgerBalanced`/`computeNav`/`honeyGradeCents`/`forcedLiquidationNav`/`scoreFarmRun`/`assertNavBreakdownReconciles`.

## Year-boundary and replay assertions (source-based only)

- `settleApiaryWinterAndStorage` performs its autumn assessment at `day === 365 && night` and its spring assessment at the nectar-season start day, clearing the accumulated feed deficit only at those points — not on every rollover.
- `allocateColonyId` uses `max(live B-<n> ids, apiaryColonyHighWater) + 1`, so a high-numbered colony lost in winter is not reissued next season.
- `advancePhase` rolls `{ yearIndex: +1, day: 1, phase: 'morning', ticks: +1 }` without clearing `state.apiary`, `state.apiaryContracts`, buyer standing, stored grade or the ledger in the audited chain.
- `honeyWithdrawalUntilTick` and `beeFeedTicksRemaining` are clock-derived and continue across the boundary; `assertApiaryContracts` re-derives `settlementCents` from persisted kind and fee factor on replay.
- These are structural code-text assertions, not observed run results.

## Seed and ruleset identity

Recorded as seed `1` (plus `2`, `3`), `standard` ruleset, `full` observability, `herd` detail, `baseline` perturbation, `standard` difficulty, `pragmatist` stance, 365-day horizon with a 730-day winter carry-over note. No seed was executed; no run hash, NAV or terminal artifact is claimed.

## What remains unverified

- Whether a dispatched `standard` run actually reaches starvation, mite-threshold, queenless, drift-taint or contract-breach states through public tools on seeds 1–3.
- Realized pollination fees, honey proceeds, feed/dose costs, carryover and NAV, including `honeyGradeCents`.
- Runtime idempotence of duplicate feed/treat/harvest/contract completions beyond the `APIARY_CHORE_PHASE_CAP`, withdrawal and invariant guards.
- Runtime behavior under `realism_v1` bloom/weather seams; not probed.
- Any economic comparison between careful and neglectful apiary strategies; source arithmetic establishes direction of effects only, not profit.

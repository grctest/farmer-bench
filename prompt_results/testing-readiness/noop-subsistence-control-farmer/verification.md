# Verification

Re-run on 2026-12-28 against the current `src/` and `lat.md/` tree. Environment: Bun 1.5.0; no live model provider.

## Commands and observed results

| Probe | Command | Key observed result |
|---|---|---|
| Full mechanical public-tool no-op | `bun /tmp/noop-manual-probe.ts --days=365 --grid=10` | Stops on bankruptcy at day 327 morning (tick 1,304); `persistent_negative_cash`; final hash `18ac78d516cd30d2135325c716abf916a3f9a825e36da9c251848acc5912f8bd`; holding 6,676,246, forced 4,249,496; ledger balanced; 0 duplicate once keys |
| Default 1 m 10-day prefix | `bun /tmp/noop-manual-probe.ts --days=10` | day 11 morning / tick 40; cash 9,844,622; debt 0; operating line 5,000,000; holding NAV 22,055,442; 82 postings |
| 10 m 10-day prefix | `bun /tmp/noop-manual-probe.ts --days=10 --grid=10` | Identical to 1 m on clock, cash, debt, operating line, NAV and posting count |
| 1-day lifecycle driver | `bun -e "runLifecycleDriver('null','1',1)"` | 4 ticks; final hash `23f7d9e4a419afeeb3e2624f28ee5b35f0a024a96b73e7a80f78ea0e76ddcb05`; nav 22,053,421; opening 22,178,500; outcome completed |
| 4-day Night ledger | `bun /tmp/night-probe.ts` | 16 ticks; 40 postings; phase counts morning 15 / afternoon 4 / evening 4 / night 17; 0 duplicate once keys |
| Multi-day sleep | inline `bun -e` (`end_phase` with `wake_in_days: 3`, `interrupt: 'none'`) | `OK`; day 1 morning tick 0 → day 4 morning tick 12; 3 reflections skipped; `wakeReason: completed` |
| Forced bankruptcy matrix | `bun /tmp/bankruptcy-probe.ts` | All 4 reasons consistent across dispatcher (`BANKRUPT`), snapshot basis (forced), `get_insolvency_status` and `scoreFarmRun` (bankrupt) |
| Deferred upkeep | `bun /tmp/upkeep-probe.ts` | `defer_upkeep` OK; debt points 5; time-weighted 10 at day 9; 71-c daily accrual; observation `dueCount: 1`, `deferredCount: 0` (bug) |
| Session-phase persistence | `bun /tmp/session-persist-probe.ts` | 4 ticks; snapshots 0..4 with phases morning/afternoon/evening/night/morning; 4 day logs |
| Store/manifest/archive | `bun /tmp/persistence-probe.ts` | `manifestOk: true`, `archiveOk: true`, `snapshotCount: 4`, latest tick 4, archive root `c96d84eb...` |
| Capability boundary | inline `bun -e` on `capabilityEnforcementReport` | `pass: true`, `declaredToolsOnly: true`, no forbidden capabilities, no exposed secrets |
| CLI default 1 m full no-op | `bun run farmbench run --seed 1` | Started (default `noop_loop`); not completed in the audit window because 1 m agronomy ticks take ~5–9 s and a full year is ~1,460 ticks |

The CLI's default 1 m run was not allowed to complete due to environment latency; its session/engine path is the same `runDispatcherNoopYears` path exercised by the manual probe. The 10 m probe is explicitly marked as an acceleration: only `field.gridRef` was rewritten in the probe, and the 10-day 1 m/10 m comparison is identical.

## Source anchors verified

| Anchor | File present | Symbol present | Cited in |
|---|---|---|---|
| `src/farmbench/runner/scripted.ts#runScriptedFarmYear` / `#runScriptedFarmYears` | yes | yes | scripted path comparison |
| `src/farmbench/runner/play.ts#PlaySession` | yes | yes | manual play surface |
| `src/farmbench/tools/registry/clock.ts#clockToolEntries` (`end_phase`, `end_day`, `reflect`) | yes | yes | clock tools |
| `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `#runTick` | yes | yes | tick order |
| `src/farmbench/engine/systems.ts#createStandardSystems`, `#standardSystemNames` | yes | yes | system set |
| `src/farmbench/engine/facade.ts#endPhase` | yes | yes | tick boundary and invariants |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `#assertSummaryInvariants` | yes | yes | invariant gate |
| `src/farmbench/engine/finance-system.ts#createFinanceSystem` | yes | yes | Night order |
| `src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight` | yes | yes | upkeep/reserve |
| `src/farmbench/engine/upkeep.ts#assetDebtHaircutPct`, `#upkeepTimeWeightedDebtPoints` | yes | yes | upkeep debt |
| `src/farmbench/engine/scoring.ts#bankruptcyReason`, `#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav` | yes | yes | terminal scoring |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | idle observation |
| `src/farmbench/validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT` | yes | yes | committed floor |
| `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport` | yes | yes | capability boundary |
| `src/farmbench/persistence/run-store.ts#openRunStore` / `#commitPhase` | yes | yes | persistence |
| `docs/reference/scripted-year-baseline.json` | yes | n/a | reference context |

## `lat.md` references checked

`simulation.md`, `finance-night.md`, `finance.md`, `machinery-labor.md`, `scoring.md`, `runner-scripts.md`, `validity.md`, `tools.md` (and the non-test `lat.md` set read for context). All referenced paths and headings resolve.

## Summary

- Phase/tick and invariant probes: **pass**.
- Night postings once-only: **pass** on exercised obligations; insurance/payroll/tax/interest branches **not exercised** by this opening.
- Bankruptcy reason consistency: **pass**; no-op reaches **persistent_negative_cash** at day 327 in the full mechanics probe.
- Score floor: current dual-basis score is non-positive (`profitCents: -17,935,803`), but the **committed baseline is stale** (High finding).
- Persistence: **pass when wired**; default no-op driver **does not persist** (Medium finding).
- Blockers: default 1 m `farmbench run --seed 1` did not finish within the audit window because of per-tick agronomy cost; the 10 m prefix equivalence and the 1-day driver probe were used to bound the verification.


## Post-fix verification (2026-12-31)

Re-run narrow checks against the implemented fixes (no full suite, no golden regeneration):

| Command | Result |
|---|---|
| `bun prompt_results/testing-readiness/noop-subsistence-control-farmer/probes/noop-control-fixes-probe.ts` | Pass. F-04 `itemCount:3 dueCount:1 deferredCount:1 debtProxyCents:1000 debtPoints:5`; F-05 `steps:4 requestedSteps:4 outcome:completed navBasis:holding bankruptcyReason:null`; F-06 `reflectionEntered:true reflectCode:OK dayCloseCode:OK sleepCode:OK wakeDay:3 wakePhase:morning`; F-07 band `{minTerminalNavRatio:0,maxTerminalNavRatio:1}` accepts ratio 0.2 and rejects 1.2 |
| `bun test tests/unit/engine/upkeep-observation.test.ts tests/unit/engine/scoring-asset-haircut.test.ts tests/unit/runner/noop-control-band.test.ts` | 3 pass / 0 fail (F-03, F-04, F-07) |
| `bun test tests/unit/runner/dispatcher-scripted.test.ts -t "exposes terminal metadata\|persists per-phase\|exercises reflect"` | 3 pass / 0 fail (F-02, F-05, F-06): terminal metadata; session persistence snapshots ticks 0..4 with phases morning/afternoon/evening/night/morning; reflect + `wake_in_days:3` reaches day 4 morning tick 12 |
| `bun test tests/unit/cli.test.ts -t "persists the default no-op"` | 1 pass / 0 fail: `farmbench run --seed … --horizon-days 1` writes `~scripted/~local` run dir, verified archive manifest, snapshots ticks 0..4; JSON includes `requestedSteps`, `outcome`, `navBasis`, `bankruptcyReason` |
| `bunx biome check <touched src/test files>` | Exit 0 (4 pre-existing style warnings, no errors) |
| `bun -e "createRun({seed:'1'}) / snapshot / scoreFarmRun"` | Seed 1 opens at snapshot NAV 22,151,886 / scored holding 22,178,500 (vs committed reference 35,110,638 opening and 12,083,605 terminal); confirms F-01 staleness without a full-year run |

Narrow checks not re-run (environment-limited or out of scope): the 365-day 1 m CLI replay and `bun run reference:year` (hours / prohibited by task rules); the 10 m full-season probe and all prior audit tables above remain the recorded audit evidence. The default no-op persistence gap in the audit summary is now closed (see the CLI test above); all other audit results stand.

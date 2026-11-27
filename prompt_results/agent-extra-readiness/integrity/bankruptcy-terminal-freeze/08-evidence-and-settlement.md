# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year plus the named guard/scoring harnesses show the freeze holding identically, or does one path keep settling?

## Observed evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Environment smoke | `smoke_completed`, 4 phases, `ticks: 4` | `bun run farmbench smoke --seed 1` |
| No-op year | `steps: 1460`, `navCents: 20052656`, `finalHash: 21cf24d5c9e9879…62015` | `bun run farmbench run --seed 1` |
| Opening NAV | `21166000 / holding` | `navSnapshot(createRun({seed:'1'}))` |
| Bankrupt NAV (3 reasons) | `16268100 / forced` | snapshot, `navSnapshot`, score, observation, envelope |
| Bankrupt NAV (`persistent_negative_cash` fixture) | `5568100 / forced` | same surfaces |
| Guard/scoring tests | 6 pass, 0 fail, 22 expect() calls | `bun test tests/unit/runner/invoke-guards.test.ts tests/unit/scoring/nav-basis.test.ts` |
| Settlement calls after bankruptcy | 9/9 `BANKRUPT`, cash/ledger/hash/ticks unchanged | probe2, probe3 (four reasons) |
| Batch / direct / `endPhase` / sleep | `['OK','BANKRUPT']` / `BANKRUPT` / unchanged hash / `wakeReason.bankrupt` | probe3 (four reasons) |
| `get_*` tools swept | 127 checked, 0 mutated state | probe2 |
| Caller `completed` override | defeated: `outcome: bankrupt`, forced terminal | probe2, probe3, test |
| Divergent surface | `get_lender_status` = holding NAV (21166000 / 10466000) | probe2, probe3 |

## What works

- The horizon is real: 1460 ticks = 365 days × 4 phases (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `src/farmbench/engine/clock.ts#PHASE_WINDOWS`), and the no-op run ends with a stable hash and NAV.
- The named harnesses are live and passing: `isTerminatedCallBlocked` is exercised by `tests/unit/runner/invoke-guards.test.ts:8-15`, and `scoreFarmRun`'s bankruptcy override, snapshot basis, observation basis and rankability are exercised by `tests/unit/scoring/nav-basis.test.ts:45-111`.
- A full season cannot quietly continue settling after bankruptcy: `endPhase` freezes the clock (`facade.ts:274-277`), `advanceSleepDays` stops with `wakeReason.bankrupt` (`phase-advance.ts:300-306`), and the scripted driver checks `bankruptcyReason` at each day boundary (`src/farmbench/runner/scripted.ts:190`, `:683`) and also inherits the dispatcher guard through `invokeDirectTool`.
- `get_observation` remains callable and its `finance.navCents` follows the forced basis, so the surviving read path is consistent with the persisted snapshot.

## What is broken or missing for an AI agent

- **One path keeps quoting the pre-freeze basis.** `get_lender_status` is the only observed surface that disagrees; because it is a `get_*` tool it stays callable after termination, so a careful agent that cross-checks its credit standing will get a holding-basis number and may conclude the farm is solvent.
- **The freeze is invisible until probed.** The 1460-tick CLI result and the prompt never carry a bankruptcy flag or `navBasis`; a model-driven season would only learn of termination through a `BANKRUPT` rejection.
- **The terminal-settlement helpers named in the docs are not wired into production.** `src/farmbench/engine/scoring.ts#terminalSettlementPayout:759` and `#terminalLiquidationBeatsHolding:824` have no callers in `src/` or `scripts/`; they appear only in `tests/unit/engine/terminal-nav-hardening.test.ts`, `tests/unit/engine/agent-readiness-wave-f.test.ts`, `tests/unit/validity/engine-executed-exploits.test.ts` and `tests/unit/validity/scoring-validity.test.ts`, and are not re-exported by `public/engine*.ts`. `lat.md/scoring.md#NAV and outcomes:11` says `terminalSettlementPayout` "settles the final basis" and `lat.md/design-decisions.md#Gameability resistance:47` says `terminalLiquidationBeatsHolding` "proves terminal liquidation cannot beat holding" — both are test-only today.

## Fix

1. Wire `get_lender_status` to the terminal NAV rule (stage 6 fix) and add `navBasis` to the envelope/observation, so the seed-1 year's observable outputs are internally consistent.
2. Either call `terminalSettlementPayout` from the run-close path (run manager / season settlement) so the documented final payout is real, or relabel it as advisory in `lat.md/scoring.md#NAV and outcomes` — same for `terminalLiquidationBeatsHolding` in `lat.md/design-decisions.md#Gameability resistance`.
3. Add a fixed-seed season probe to the harness set that forces bankruptcy mid-year and asserts: 0 post-bankruptcy mutations, forced basis on all five surfaces, and a `terminal` observation carrying the reason.

## Evidence citations

`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/engine/facade.ts#endPhase:274-277`, `src/farmbench/runner/phase-advance.ts#advanceSleepDays:275-305`, `src/farmbench/runner/scripted.ts:190`, `:683`, `src/farmbench/engine/scoring.ts#terminalSettlementPayout:759`, `#terminalLiquidationBeatsHolding:824`; `tests/unit/runner/invoke-guards.test.ts`, `tests/unit/scoring/nav-basis.test.ts`; probes probe1/2/3/4.json, `seed1-run.json`; `lat.md/scoring.md#NAV and outcomes`, `lat.md/design-decisions.md#Gameability resistance`.

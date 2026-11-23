# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that 1460 canonical ticks hold, or is the count cosmetic?

## Intended contract (docs)

`lat.md/validity-evidence.md#Baselines` says `docs/reference/scripted-year-baseline.json` records a deterministic 365-day scripted result and that the check script recomputes NAVs and lot counts against a fresh dispatcher run; it is reproducibility evidence, not a profitability claim. `lat.md/runner-scripts.md#Scripted farm driver` says the driver dries and delivers the harvest lot before selling. `lat.md/scoring.md#NAV and outcomes` and `lat.md/architecture.md#Run lifecycle` say `scoreFarmRun` and `writeRunArchiveManifest` close out a run. `README.md` says `farmbench run` advances a no-op run for one 365-day year.

## What works

- The count is real, not cosmetic. `bun run farmbench run --seed 1` → `steps: 1460`, `finalHash: 8a648f9901…`, `navCents: 19359296`. `bun run farmbench run --seed 1 --driver scripted_farm_year` → `ticks: 1460`, `finalHash: b5ec822f7f…`, `navCents: 21374167`, `soldCropLots: 1`, `rejectedCropLots: 0`, `cropSaleRevenueCents: 671688`, `harvestedCropLots: 1`, `collectedEggLots: 364`. Both complete within the 365-day horizon and settle a scored NAV.
- The dispatcher-driven year lands on the exact same closing coordinate and hash as the no-op CLI driver (`yearIndex:1, day:1, phase:'morning', ticks:1460`, `8a648f99…`), so the 1460 count is an observable property of the public tool path, not only of a driver loop.
- Settlement work is keyed to the canonical tick. `src/farmbench/engine/clock.ts#clockAtTick:82-97` is used by `src/farmbench/engine/state/invariants.ts:14,277`, `src/farmbench/engine/financial-report.ts#buildFinancialReport:159`, `src/farmbench/engine/observe.ts:1798,2248`, and `src/farmbench/cli/commands/timeline.ts:61-63` to date postings and work orders from a persisted tick — a live caller chain, not a published helper.
- The four-phase commit trace is complete: 365 morning, 365 afternoon, 365 evening, 365 night commits for one seed-1 year ([Stage 5](05-phase-commit.md)), so the nightly settlement finance order (`finance-night.md`) executes once per day across the year.

## What is broken or missing for an AI agent

- **The evidence is operator-facing, not agent-facing.** The 1460 count appears in CLI JSON and in `docs/reference/scripted-year-baseline.json`, but no tool returns `steps`/`ticksCommitted` and `buildObservation` has no `ticksPerCropYear` or `phaseCommitIndex` ([Stages 1, 5](01-orientation.md)). An agent cannot cite tick evidence in its own reasoning.
- **The 1460 number is produced by a literal in the no-op driver, not by the published tick-base constant** ([Stage 2](02-tick-base.md)). The evidence is reproducible today but is not bound to the calendar primitive.
- **The commit ledger is not a clean 1460-row tick log.** 1824 phase-resolution rows, 364 duplicated tick ids, and no row at tick 1460 ([Stage 5](05-phase-commit.md)) mean that "count the snapshots" is not a valid verification method for an agent.
- **Profitability is out of scope and unresolved:** the scripted year settles cash and lots but the published reference is reproducibility evidence with no profitability floor (`lat.md/validity-evidence.md#Baselines`). This audit makes no profitability claim.

## Fix

1. Publish a compact `seasonEvidence` view through a read-only tool with `{ticksCommitted:1460, canonicalPhaseCounts, stateHash, catalogHash, seed, rulesetId}` derived from the phase-commit counter and `facade.stateHash`.
2. Replace the hardcoded 1460 in `dispatcher-scripted.ts:46` with `TICKS_PER_CROP_YEAR` and assert the driver's final clock equals `clockAtTick(years * TICKS_PER_CROP_YEAR)` before printing evidence (Stage 2 fix).
3. Give reflection commits a distinct kind/coordinate and add a monotonic `phaseCommitIndex` (Stages 5/7 fixes), so `ticksCommitted` and commit-row count agree.

## Evidence citations

CLI `--seed 1` probes (see [README.md](README.md) probe table): no-op `steps:1460`, `finalHash`, `navCents`; scripted `ticks:1460`, `finalHash`, `navCents`, `soldCropLots`, `cropSaleRevenueCents`; dispatcher probe `final {yearIndex:1,day:1,phase:'morning',ticks:1460}` and `finalHashesIdentical:true`. Source: `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:36-49`; `src/farmbench/engine/clock.ts#clockAtTick:82-97`; `src/farmbench/engine/state/invariants.ts:14,277`; `src/farmbench/engine/facade.ts#stateHash:328-330`; `src/farmbench/cli/commands/timeline.ts:61-63`. Docs: `lat.md/validity-evidence.md#Baselines`, `lat.md/runner-scripts.md#Scripted farm driver`, `lat.md/architecture.md#Run lifecycle`, root `README.md`.

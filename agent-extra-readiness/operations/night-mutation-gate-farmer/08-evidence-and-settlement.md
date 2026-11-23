# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that the gate holds, or is it cosmetic?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Smoke clock plumbing | `phasesAdvanced:4`, clock `morning:d2:t4`, hash `e4f7b0d0…` | `bun run farmbench smoke --seed 1` |
| No-op year steps | 1460 (365 × 4) | `bun run farmbench run --seed 1` |
| Terminal NAV | 19,359,296 cents | same run |
| Terminal state hash | `8a648f99018c343e6ab8d724fc7160ac3ce2d0e468c09694dd3a4baca67fa4a2` | same run |
| Dispatcher year ticks / calls | 1460 ticks in 1459 advance calls, 0 blocked | `probe-365-phase-observability.out` |
| Phases observed before an advance | morning 365, afternoon 365, evening 365, reflection 364, **night 0** | same probe |
| Forced Night clock | `night:d1:t3` after 3 direct `endPhase` calls | `probe.out` (`forcedNight`) |
| Night observation | `ok:true`, `phase:'night'`, 35 keys, no `clock` object | `probe.out` (`orientation`) |
| Night mutations refused | 4/4 `PHASE_NOT_ALLOWED` with reason text | `probe.out` (`gateProbes.mutations`) |
| Night dry-run previews | 2/2 `PHASE_NOT_ALLOWED` (helper works when called directly) | `probe.out`, `probe-dryrun-valid.out` |
| Night reads | 5/5 targeted reads `OK`; 130/142 readOnly tools `OK`, rest domain rejects, 0 mutated state | `probe.out`, `probe-extra.out` |
| Night advance out | `end_phase` at `night:t3` → `OK`, `morning:d2:t4` | `probe.out` (`phaseAdvance`) |
| Night settlement (real) | evening→night hash changed, ledger postings 3→4; next night postings 10, cash 10,000,000→9,944,236 | `probe-dryrun-valid.out` (`nightSettlement`) |

## What works

- The four-phase clock and horizon are real: 365 days × 4 phases = 1460 ticks, matching `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` and `src/farmbench/engine/clock.ts#PHASES`, and the deterministic no-op year reproduces a stable hash/NAV for seed 1.
- Night settlement is not cosmetic: the night tick runs real finance subsystems (`src/farmbench/engine/finance-system.ts#createFinanceSystem`, `lat.md/finance.md#Night settlement`, `lat.md/finance-night.md`), changing the hash, growing ledger postings and drawing down cash by day 2. The gate protects a tick that actually does work.
- In a forced/resumed Night session the gate is fully observable: clear `PHASE_NOT_ALLOWED` code, state unchanged, reads and `end_phase` still working, aliases and batches unable to slip a mutation through.

## What is broken or missing for an AI agent

- **No real season action ever exercises the gate.** All 365 Night ticks are committed inside the evening `end_phase` cascade (`src/farmbench/runner/phase-advance.ts#advanceInteractivePhase:225-235`); the agent observes 0 Night phases and logs 0 blocked calls over the whole year. The gate's effect on the published 365-day evidence is therefore *cosmetic* — it is a defensive invariant for forced/resumed sessions, not a control the agent experiences. This directly contradicts the framing in `lat.md/simulation.md#Phase clock` that describes the gate as an enforced boundary of the agent's operational loop.
- **The gate produces no settlement of its own.** A refused mutation changes no state, posts no ledger entry, emits no metric and leaves no leaderboard/validity trace; the only observable difference is a rejection envelope in the transcript. Nothing in `lat.md/validity.md#Publication gates` or `lat.md/scoring.md#Rankability and validity gates` consumes "gate held" as evidence.
- **A Night-only mutation tool is dead while its effect is duplicated.** `advance_aquaculture_night` (`src/farmbench/tools/registry/crop-animal-expansion.ts:575`, `phase:'N'`) is advertised at Night but refused `PHASE_NOT_ALLOWED`, and is not advertised at morning either; `advanceAquacultureNight` is already called by the engine tick in `src/farmbench/engine/systems.ts:106`. The tool can never be invoked through the public dispatcher — a published function with no reachable caller, exactly the seam the prompt asks to record.
- **Dry-run's documented Night survival is absent from the year's evidence** (stage 3): no preview call is made during any of the 365 Night ticks because the agent never orchestrates a Night turn.

## Fix

1. Emit a per-run `nightGate` evidence record from `src/farmbench/runner/dispatcher.ts` (or the season report) counting, per day, `phase:'night'` observations, mutations attempted, mutations refused with `PHASE_NOT_ALLOWED`, dry-run previews served, and phase advances — then assert it in the `--seed 1` golden so "the gate held" becomes observable evidence rather than an inference.
2. Either expose Night as a real, zero-round decision phase (split `advanceInteractivePhase`) so the record is non-trivially populated, or amend `lat.md/simulation.md#Phase clock` to state plainly that Night is settlement-only and the gate is an invariant for resumed/forced sessions.
3. Remove the unreachable `advance_aquaculture_night` tool entry in `src/farmbench/tools/registry/crop-animal-expansion.ts:575` and document `advanceAquacultureNight` as engine-tick-only, or mark the tool `readOnly:false` but with an explicit night-safe capability flag that the gate honours.
4. Wire a `nightGateHeld` boolean into the run result provenance (`src/farmbench/runner/results.ts#buildResultProvenance`) so publication evidence can assert the gate was live.

## Evidence citations

`src/farmbench/runner/phase-advance.ts#advanceInteractivePhase:209-251`; `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`; `src/farmbench/engine/clock.ts#PHASES:4`; `src/farmbench/engine/finance-system.ts#createFinanceSystem`; `src/farmbench/tools/registry/crop-animal-expansion.ts:575`; `src/farmbench/engine/systems.ts:106`; `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight:272`; `lat.md/finance.md#Night settlement`; `lat.md/validity.md#Publication gates`; probes `seed1-year.out`, `probe-365-phase-observability.out`, `probe.out`, `probe-extra.out`, `probe-dryrun-valid.out`, `probe-aquaculture.out`.

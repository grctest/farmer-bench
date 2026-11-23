# Stage 1 — Canonical baseline

This stage captures the seed-1 farm state before any fidelity transform and defines what "canonical" means for the audit. The baseline is the unlabelled `createRun({seed:'1'})` state; any fidelity level is supposed to be a view layered on top of it.

## What the design promises

`lat.md/providers.md#Fidelity and perturbation` states that "observability and perturbation change what the model sees, never canonical state." `lat.md/catalog.md#Run configuration` adds that observability "changes fidelity" but "none of them change rules or scoring semantics." `lat.md/state-model#Core and extensions` defines `FarmState` as the canonical aggregate, and `lat.md/design-decisions#Determinism first` requires canonical serialization to be bit-identical for replay.

The clock is `src/farmbench/engine/clock.ts#PHASE_WINDOWS`: four phases per day, night non-interactive, 1460 ticks per crop year (`lat.md/simulation#Phase clock`, `lat.md/core-primitives#Calendar`).

## Observed baseline

From probe §1 (`bun /tmp/opencode/observability-probe.ts`):

- `createRun({seed:'1'})` → `stateHash a103cd896d94…`, `runConfig: undefined` (no config stamped on the canonical opening).
- `bun run farmbench smoke --seed 1` → 4 phases advanced, `stateHash e4f7b0d0af96…` (smoke is clock plumbing only, not a scored run).
- Direct scripted year at `full` (probe §7) → `finalHash d10cbf01e064…`, `navCents 18909506`, `profit -7676494`, one sold crop lot, `cropSaleRevenueCents 439926` — identical at all four fidelity levels when no provenance is stamped into state.

## What works

- The opening state is deterministic for a fixed seed and has no observability seam until a caller supplies one.
- `src/farmbench/engine/observe.ts#buildObservation:667` reads only `FarmState`; its options interface (`ObservationOptions:615-628`) has no fidelity field at all. Nothing in the observation builder can be steered by a level.
- `src/farmbench/engine/facade.ts#createRun:90-163` builds state once and validates it with `assertStateInvariants` at line 154.

## What is broken for the view-only contract

The baseline changes as soon as a fidelity label is supplied, before any tool call:

| Path | Observed state hash |
|---|---|
| `createRun({seed:'1'})` | `a103cd89…` |
| `createRun({seed:'1', observability:'full'})` | `b1305710…` |
| `… observability:'noisy'` | `6851a1ea…` |
| `… observability:'delayed'` | `c22943f5…` |
| `… observability:'missing'` | throws `unknown observability level: missing` |

`src/farmbench/engine/run-config.ts#resolveRunConfig:210-248` writes `observability`, `noisePct`, `delayHours`, `missingRecordPct`, `ambiguousAlertPct` and `profileIds` into `RunConfigState`, and `src/farmbench/engine/facade.ts#applyRunConfigToState:283-338` attaches that seam to `FarmState`. Because `src/farmbench/engine/facade.ts#stateHash:328` hashes the whole state, the canonical identity at seed 1 now depends on a presentation label. This is finding F1.

## Fix direction

Keep fidelity labels out of hashed farm state: carry them in `RunProvenance`/manifest only (see F1), and add a metamorphic assertion that `stateHash(createRun({seed:'1'}))` is equal across all levels before the first tick.

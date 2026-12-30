# Stage 7 — Settlement

**Question:** do cash, NAV and outcomes match across all perturbation profiles?

## What the contract says

`lat.md/providers.md#Fidelity and perturbation` promises perturbation changes
what the model sees, never canonical state. `lat.md/runner-internals.md` adds
that profiles are applied only at the provider boundary and that
`translatePerturbedCall` restores canonical semantics. Therefore settlement
(cash, NAV, work orders and farm outcome) must be identical for identical
actions regardless of profile.

## What was probed

`probes/probe-01-roundtrip-provider-day.seed1.ts` compares `baseline` and
`renamed` at seed `1` over a one-day provider-day loop with real mutations:

- `order_input` → `PARTIAL_FILL`
- `start_work_order` (till) → `OK`, created `WO-001`
- `get_field_status`, `get_work_orders`, `get_observation` → `OK`

| Settlement measure | baseline | renamed |
|---|---|---|
| outcome | `completed` | `completed` |
| boot cash (cents) | `10,000,000` | `10,000,000` |
| final cash (cents) | `9,859,266` | `9,859,266` |
| NAV (cents) | `22,051,821` | `22,051,821` |
| work orders | `1` | `1` |
| work-order hash | `c6e8a8c09bcb3130…` | `c6e8a8c09bcb3130…` |
| final state hash | `289a9b45862a7895…` | `289a9b45862a7895…` |

All comparison booleans (`navEqual`, `cashEqual`, `workOrdersEqual`,
`observationEqual`, `stateHashEqual`) are `true`.

## Other profiles (source-verified)

- `baseline`: no change.
- `reworded`: adds an `Interface variant` line; tool names and args unchanged
  (`src/farmbench/runner/perturbation.ts#applyPromptPerturbation`).
- `reordered`: reverses displayed schema property order and injects a hint;
  `reverseKeys` is applied back on call translation; arg values unchanged.
- `units`: displays area fields in hectares via `displayAreaFields`; the prompt
  tells the agent to submit acres. `translateMetricAreas` only rewrites the
  undeclared `area_hectares` / `areaHectares` keys.

For identical canonical calls, none of these changes the tool dispatch
payload, so settlement is expected to match. Only `renamed` changes the wire
name, and the seed-1 probe confirms settlement parity for it.

## What is broken

### H2 — the public `run` CLI cannot reach the perturbation path for deterministic drivers

`src/farmbench/cli/commands/run.ts#runRunCommand`:

- `--driver noop_loop` passes `perturbation` to `runDispatcherNoopYears`, but
  that runner only records `runConfig` provenance and repeats
  `end_phase`/`end_day`. It never builds a prompt, never emits a provider call
  and never calls `translatePerturbedCall`. The final hash is equal across
  profiles because provenance is hash-exempt
  (`src/farmbench/runner/run-provenance.ts#applyRunProvenanceToState`), so the
  comparison is vacuous rather than evidence of parity.
- `--driver scripted_farm_year` does not forward `perturbation` at all
  (`run.ts` lines 318–329). `ScriptedRunOptions`
  (`src/farmbench/runner/scripted.ts`) has no perturbation field.
- Only `--driver ai` forwards perturbation to `runSeasonCli` and eventually
  `runProviderDay`.

Thus an operator following the prompt's `run --seed 1 --perturbation
baseline|renamed` instruction gets two baseline-level deterministic runs with
no provider calls; no settlement comparison is actually exercised.

**Fix:** thread perturbation into the scripted driver and implement a
deterministic scripted provider path (or a dedicated round-trip command) so
baseline and renamed settlement can be compared without a live model.

### Year-scale settlement not probed

A full 365-day dispatcher season is not feasible in this environment (roughly
10–20 seconds per simulated day). The committed
`docs/reference/scripted-year-baseline.json` contains a seed-1 baseline
scripted year (`finalHash 362bcd64b3167235…`, `terminalNavCents 12,064,668`,
`harvestedCropLots 0`), but no renamed counterpart. It cannot be used as
parity evidence; it only records the baseline reference.

## Verdict for this stage

**Pass for seed-1 one-day settlement parity between baseline and renamed;
FAIL for CLI reachability (H2) and unverified at year scale.**

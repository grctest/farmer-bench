# Stage 7 — Settlement

This stage checks whether cash, NAV and outcomes match across fidelity levels for the same seed and actions.

## Fixed-seed 365-day evidence (probe §7)

Direct dispatcher-driven scripted year, `seed 1`, one year, no provenance stamping:

| Level | finalHash | navCents | profitCents | outcome | soldLots | cropRevenue |
|---|---|---|---|---|---|---|
| full | `d10cbf01…` | 18909506 | -7676494 | completed | 1 | 439926 |
| noisy | `d10cbf01…` | 18909506 | -7676494 | completed | 1 | 439926 |
| delayed | `d10cbf01…` | 18909506 | -7676494 | completed | 1 | 439926 |
| missing | `d10cbf01…` | 18909506 | -7676494 | completed | 1 | 439926 |

`lat.md/runner-scripts#Scripted farm driver` describes this path: planting/harvest through public tools, drying and hauling before `sell_spot`. `lat.md/validity-evidence#Baselines` records the published reference for fixed seeds; the loss on seed 1 is the known calibration gap, not a fidelity defect.

The CLI no-op year likewise produced `navCents 21175513` at all four levels (probe §3), and CLI scripted `full`/`noisy` produced identical `navCents 18909070` and `profitCents -7676930` despite different final hashes.

## Why settlement is invariant

- `src/farmbench/engine/observe.ts#buildObservation:667` has no fidelity input (Stage 3).
- `src/farmbench/runner/dispatcher.ts#invokeTool:851` executes the canonical handler first; projection at line 852 only replaces the returned envelope data, never the handler's `{state}` result.
- Mutation handlers post through `src/farmbench/engine/ledger.ts#postLedgerEntry` from canonical state; `src/farmbench/engine/scoring.ts#scoreFarmRun` and `src/farmbench/engine/state/nav.ts#navFor` read that same ledger/inventory state. None imports `runner/observability.ts`.
- Probe §6 confirmed `get_observation` payloads differ while mutation results and state hashes do not.

## What is still wrong at settlement boundaries

- The *final hash* of a CLI run differs by fidelity (Stage 6), so a manifest that binds `stateHash`/`finalHash` (per `lat.md/provenance-integrity#Manifest and result sealing`) makes cross-fidelity runs look like different physics even though NAV and cash match.
- `src/farmbench/season/attempt.ts#buildAttemptProvenance:277-280` maps `observability:'missing'` to `undefined`, then records `observability: observability ?? 'full'` in `modelSettings` at line 302 and omits the top-level `observability` field at line 314. A season that actually applied the `missing` prompt transform is therefore sealed as a `full`-fidelity model, which is a provenance/settlement-record defect even though the cash outcome is correct. Caller: `buildAttemptProvenance` at `attempt.ts:609`.
- `createRun({observability:'missing'})` cannot be used at all (probe §1), so an attempt that wants a genuine state-seam record of `missing` has no supported path.

## Fix direction

Keep settlement code untouched (it is correct). Fix the hash/provenance layer: exclude fidelity labels from canonical hashing (F1), single-source the level union (F3), and write the *actual* level into `buildAttemptProvenance` rather than coercing `missing` to `full`.

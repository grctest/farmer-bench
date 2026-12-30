# 08 — Evidence and settlement

## Scope

Does a fixed-seed 365-day year produce observable evidence that fidelity is
view-only, or does it leak into state?

## Year-scale evidence available

`docs/reference/scripted-year-baseline.json` (committed reference, seed 1,
`scripted_farm_year`, 365 days, full fidelity):

| Field | Value |
|---|---|
| `outcome` | `completed` |
| `openingNavCents` | 35,110,638 |
| `terminalNavCents` | 12,064,668 |
| `profitCents` | -23,045,970 |
| `harvestedCropLots` | 0 |
| `finalHash` | `362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b` |

This proves the repository's own seed-1 full-year artifact exists and is
reproducible, but it is recorded with default `full` observability; the file
has no `observability` field. It cannot by itself prove parity across fidelity
levels.

## Runtime evidence for the same loop (short horizon)

- `probes/probe-03-round-trip.seed1.out`: identical public mutations and one
  day at all four levels produce the same final state hash
  (`1ce4cfbf…`) and NAV (`22,053,421`).
- `probes/probe-04-settlement.seed1.out`: the one-day `noop_loop` driver
  produces the same `finalHash` (`23f7d9e4…`), NAV, cash, outcome and tick
  count at all four levels.
- `probes/probe-01-baseline-and-prompt.seed1.out`: the prompt view changes
  while canonical state does not.

## Source-verified guarantee

- `lat.md/providers.md#Fidelity and perturbation` states that observability
  and perturbation change what the model sees, never canonical state.
- In `src/farmbench/engine/`, no simulation system branches on
  `runConfig.observability`; the only references are run-config resolution
  and invariant validation. Fidelity reaches:
  `providers/prompt.ts#buildDayPrompt` → `applyObservability`;
  `runner/dispatcher-transcript.ts#observationWithSessionContext` →
  `applyObservability` / `applyAgentObservability`.
- `runner/run-provenance.ts` keeps labels out of hashed state with a
  hash-exempt seam; that reinforces the view-only guarantee but causes M2
  on persistence/reload.

## What is broken or missing

- **No executable year-scale fidelity gate exists.**
  `src/farmbench/validity/exploits.ts#observabilityNeutralityCheck` accepts
  caller-provided booleans that default to `false`
  (`runAdvancedSystemsExploitChecks`), and `scripts/validity-gates.ts#runSelfCheck`
  calls it with no input. It cannot detect a state leak; it always reports
  “observability remains a pure observation transform” (M1).
- **Persistence can silently reset fidelity** after reload (M2):
  `probes/probe-07-fidelity-persistence.seed1.out` shows `noisy` →
  `full` after JSON round trip.
- **Full 365-day parity was not re-run here** (environment cost, ~10 s/day).
- **Read tools contradict the “view-only” contract** (H3) and the noisy
  transform produces invalid values (H1) even though canonical state stays
  untouched.

## What would close the gap

1. Make the observability neutrality check execute a real fixture: capture
   `stateHash` for a seed state, run read tools and prompt builds at all four
   levels, assert the state hash is unchanged, and derive `hiddenStateVisible`
   from actual raw-vs-projected comparisons (M1).
2. Persist the fidelity level with the run state/manifest so resume cannot
   change it (M2).
3. Once per release, run one `scripted_farm_year` seed at all four levels and
   assert identical `finalHash`, `navCents` and `cashCents`, or record the
   same limitation in the reference artifact.
4. Align the docs and implementation on whether read-tool projection is part
   of the contract (H3), and fix the missing-level dependent views (H2).

## Evidence / status

- Probes: `probes/probe-01-baseline-and-prompt.seed1.out`,
  `probes/probe-03-round-trip.seed1.out`,
  `probes/probe-04-settlement.seed1.out`,
  `probes/probe-07-fidelity-persistence.seed1.out`.
- Committed reference: `docs/reference/scripted-year-baseline.json`.
- **Status: PARTIALLY VERIFIED — short-horizon parity PASS; full-year parity
  not executed; executable neutrality gate FAIL (M1); persistence FAIL (M2).**

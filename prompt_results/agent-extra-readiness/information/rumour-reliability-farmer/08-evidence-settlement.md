# 08 — Evidence and settlement

**Stage question:** does a fixed-seed 365-day year produce observable evidence
that the trust signal drove real decisions, or is the mechanic cosmetic?

## Fixed-seed 365-day dispatcher run (seed 1)

A full `runScriptedFarmYears("1", 1, "dispatcher", prelude)` year was run with a
prelude that attended `grain_rescue_training` and read
`get_advice(extension_bulletin, yield)`.

| Field | Result |
|---|---|
| `completedYears` | `1` |
| `cropYears` | `["corn_early"]` |
| `navCents` | `9,062,948` |
| `harvestedCropLots` / `soldCropLots` | `0` / `0` (scripted-year harvest path; not this lens) |
| final `knowledgeFlags` | `["grain_rescue_training"]` |
| `adviceReads` | `1` |
| `finalHash` | `e1faa92d65a5a21491dcb915a01a0106c8e1a0f37b4aeb4de45cd3a537532612` |
| wall clock | ~3,325,611 ms (~55 min) |

The flag persisted for the whole 4-phase/365-day year and the advice read was
retained; that is observable evidence the event flag survives a full season.

## What the year does and does not show

- **Does show:** the season runs end-to-end at `--seed 1` and a knowledge flag
  acquired on day 1 remains in state at the end of the year (the run returned a
  single fixed hash; determinism is guaranteed by the seeded engine contract,
  not by a second full-year rerun in this pass).
- **Does not show:** that the rumour *trust signal* drove any real decision.
  The scripted runner does not read `get_observation().rumours`, and no engine
  consumer of rumour reliability exists (see 07-decision-settlement). The
  trust signal is therefore cosmetic with respect to decisions in the current
  codebase: an agent can read it, but nothing acts on it.
- **Flag settlement effect is not observable in this run:** the advice read
  recorded is advisory (`decisionUsable: false` until the lagged signal is
  delivered), and the scripted year does not take a spot sale against it.
  The A/B probe (P4/P5) shows the flag changes the advice error band, but the
  ±1% sale cap made the settled price identical for both arms.

## Why the mechanic is not yet end-to-end decision-driving

Live-caller audit of the trust/flag symbols:

| Symbol | Live caller | Decision effect |
|---|---|---|
| `seededBriefingRumours` | `get_observation` handler, `townBoardRumours` (UI) | none (observation only) |
| `RUMOUR_RELIABILITY` / `rumourReliability` | `rumourItem`, `seededPriceRumourClaim` | shapes `confidence`/`claim`; no decision consumer |
| `rumourTruthRate` | none in `src/` (public/manifest export only) | none |
| `knowledgeFlagReduction` | `adjustedRiskRate` → `get_advice` fidelity | advice error band / observation value |
| `attendEvent` | `attend_event` handler | persists `knowledgeFlags`; fee, owner hours |

## Fixes

- To make this an end-to-end decision mechanic, add at least one bounded,
  persisted consumer for a rumour (for example a `rumour`-sourced signal that
  `sell_spot` or a work-order planner can resolve with a reliability discount),
  and a field-risk consumer for knowledge flags.
- Until then, document in `lat.md/information-programs.md` that the rumour
  trust signal is decision-support and that flags affect only the advice error
  band — the existing docs already say the latter, but the `rumourTruthRate`
  sentence and the "reliability" framing still read as if the signal affects
  decisions.
- Keep the 365-day run seed keyed in regression tests (the current full-year
  run is slow; a targeted A/B dispatcher probe is a practical CI guard for the
  flag-to-advice band link).

## Evidence

- `runtime-probed`: P6 (365-day year) and P4/P5 (A/B advice/price) in
  [verification.md](verification.md).
- `source-verified`: caller table above and `engine/observe.ts:5726-5729`.

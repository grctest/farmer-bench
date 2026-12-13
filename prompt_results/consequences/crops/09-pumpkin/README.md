# Consequence audit - pumpkin

Target: `prompt_results/consequences/crops/09-pumpkin/` (overnight re-run batch).
Source prompt: `prompts/consequences/crops/09-pumpkin.md`.

## Scope

What happens after a `pumpkin` stand is planted outside its window, left
unharvested, frosted, held warm or chilled, or a specialty/direct buyer rejects
the fruit: planting-window and frost consequences, pollination failure, skipped
hand-pick, bruise/rot, sub-10 C chilling injury, holding-life decay, contract
gating and settlement. Adjacent fields, hives and buyers are coupling paths only.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (repeat `2`, `3`; nothing run) |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState` - one 40-acre leased field `F-001`, no stand |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days (730 for year-boundary) |
| Weather seams | `realism_v1` for zone/grid frost and holding humidity |

## Evidence classes

- **source-verified** - read in current source.
- **committed-artifact** - catalog JSON / lat.md.
- **runtime-probed** - none. Runtime behaviour was **not re-probed**: no
  simulator, dispatcher, tests, lint/typecheck/`lat check`, full chain or provider.
- **historical** - prior `prompt_results/consequences/crops/pumpkin/` report.

## Overall verdict

**Partially functional.**

Pumpkin's designed consequences are live: the May 10-Jun 10 window with the May
15-30 optimum and a 160 final date; strong `fs25_boosted`-adjacent pollination
(sensitivity 1.0, 1 hive/ac); a real hand-harvest labour requirement (3 crew,
8 h/ac, 12,000c/ac) that binds capacity and cash; frost fruit injury (4% per
sub -1 C night, 40% cap, B/C grade ceilings); bruise and produce grades; a
produce holding seam that prices warm/ cold/ wet/ dry holding and an explicit
sub-10 C pumpkin chilling share; and contract-gated settlement with the
`fresh_pumpkin` programme.

Gaps: a signed specialty contract does not count as buyer coverage at harvest
(0.8x fallback), a failed specialty settlement applies a per-bushel discount to a
per-pound pumpkin price and zeroes the lot, and the catalog 0.85 stand fraction
is not applied at planting. Several holding/quality magnitudes are provisional.

## Separate results

- **Technical support: Functional.** Plant, frost, hand harvest, holding,
  chilling, grading and settlement all have live callers and persist state.
- **Economic result: Partially functional.** Holding/chilling and frost price
  correctly, but contract coverage and the failed-lot arithmetic do not.

## Coverage caveats

- No runtime probe; frost/holding magnitudes are source-derived.
- Prior pumpkin report is historical and reconciled in `findings-and-fixes.md`.

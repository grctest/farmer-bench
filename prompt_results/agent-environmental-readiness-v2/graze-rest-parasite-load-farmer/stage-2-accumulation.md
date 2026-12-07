# Stage 2 — Accumulation

Question: does `PARASITE_GAIN_PER_GRAZE_DAY` raise the persisted load from real graze days?

Verdict: **Functional.**

## Evidence matrix

| Dimension | Evidence | Class |
| --- | --- | --- |
| Constant | `PARASITE_GAIN_PER_GRAZE_DAY = 0.05` (`src/farmbench/engine/grazing.ts:112`) | source-verified |
| Handler | `grazePaddock` (`grazing.ts:243-308`) | source-verified |
| Tool route | `graze_paddock` (`src/farmbench/tools/registry/housing.ts:750-868`); `rotate_pasture` (`housing.ts:530-700`) | source-verified |
| Engine mutation | `parasiteLoad: min(1, load + 0.05 * demand.days)` (`grazing.ts:299-302`) | source-verified |
| Persistence | tool writes `parasiteLoad` back to `state.paddocks` (`housing.ts:850-852`, `:650-651`) | source-verified |
| Scheduler/Night | grazing is a POST action; Night rest clock does not add load | source-verified |
| Invariant | 0..1 enforced on write and by `assertPaddock` (`grazing.ts:221-223`) | source-verified |
| Observation | `data.parasiteLoad` returned by `rotate_pasture` (`housing.ts:689`) | source-verified |
| Ledger/NAV | no direct posting; NAV effect via herd consequence | source-verified |
| Source symbol | `src/farmbench/engine/grazing.ts#grazePaddock` | source-verified |

## Per-stage trace

- Tool/schema: `graze_paddock` takes `paddockId`, `herdId`, optional `days` (clamped 1..7,
  `housing.ts:811-815`). The herd must already stand on the paddock (`housing.ts:780-792`).
- Registration: both `graze_paddock` and `rotate_pasture` route through `grazePaddock`.
- Handler: computes intake from head × AU × daily forage × days × water share
  (`grazing.ts:261-275`), then raises load by `0.05 * days`.
- Engine mutation: load is capped at 1; rest clock resets to 0.
- Night caller: none for accumulation.
- Persisted state: written back into the paddock record; validated.
- Observation: rotate returns the new load; graze returns intake/overgrazed but not load in
  its data block (`housing.ts:856-866`) — minor: the agent must re-read the status.
- Ledger/NAV: no direct ledger entry.
- Evidence class: source-verified.

## Notes

- A 7-day bout adds 0.35 load; three such bouts saturate a paddock at 1.0. This is a real,
  reachable force.
- One grazing bout per herd per day is enforced (`housing.ts:766-777`), so the agent cannot
  strip several paddocks in one phase.

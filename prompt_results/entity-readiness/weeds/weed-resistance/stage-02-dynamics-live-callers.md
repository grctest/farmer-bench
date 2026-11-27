# Stage 02 — Dynamics and live callers

**Gate bottom line:** PASS.

Read the whole loop as: resistance is derived from persisted work orders, seeds each season, and gates the next spray — the "advisory-only" premise is stale.

## Trace

- **Exposed** — No dedicated tool; dynamics run inside Night/agronomy systems.
- **Reachable** — `advanceWeedSeedbank` is called for every field, including bare ones (`agronomy.ts:976-990`).
- **Executed** — `advanceWeedSeedbank` uses `(escaped ? 0.06 : 0.01)×days`, control `−0.18`, cover `−0.05×days`, clamped 0..1 (`soil.ts:1134-1151`); caller passes `days = 1 / AGRONOMY_TICKS_PER_DAY` (`agronomy.ts:989`).
- **Effective** — The returned seedbank and carryover are written to persisted field state (`agronomy.ts:1067-1068,1262-1265`).
- **Observable** — `HERBICIDE_CARRYOVER_HIGH` and `WEED_SEEDBANK_HIGH` alerts are published (`observability.ts:389-415`).
- **Settled** — No direct ledger posting from the dynamics helpers; their consequence is via yield/settlement paths.
- **Repeatable** — Loop uses current field state each tick; no dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Seedbank formula matches the prompt | `soil.ts#advanceWeedSeedbank:1142-1150` | source-verified | PASS |
| Live caller in agronomy | `agronomy.ts:979-995` | source-verified | PASS |
| Carryover decay formula matches | `soil.ts#decayHerbicideCarryover:1209-1225` | source-verified | PASS |

## Findings raised in this stage

- **WFD-02 (Medium)** — Herbicide carryover now reaches settlement, but still has no hard plant-back refusal See [findings-and-fixes.md](findings-and-fixes.md).
- **WFD-05 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.

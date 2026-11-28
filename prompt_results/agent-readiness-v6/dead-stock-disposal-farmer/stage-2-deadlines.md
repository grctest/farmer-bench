# Stage 2 — Deadlines (Partially functional)

Severity-scaled 24–72 h deadlines and the flat late fine are live, but the ruleset-gated compounding ladder is not disclosed in-tool.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `disposalClock` (`engine/livestock-husbandry.ts`), `LATE_DISPOSAL_FINE_CENTS` |
| Executed | Pass | source-verified | `animal-care.ts:658-676` posts the late fine and applies health loss |
| Effective | Pass | source-verified | `disposalClock` returns `DISPOSAL_LATE` with days-late |
| Observable | Partial | source-verified | deadline hours in observation (stage 1), but no fine forecast or active-ladder disclosure |

## Trace

`disposalClock({deathOrdinals,disposeOrdinals,clockOrdinal})` returns the code/fine/days-late used by the care handler. `pairedDisposalClear` ensures one disposal clears only one carcass, so multiple deaths are not erased by one task. Compounding (stage 4) adds a second, gated ladder with no tool-side preview (DS-03).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Flat late fine posts | source-verified | `animal-care.ts:658-676` |
| One-disposal-per-carcass pairing | source-verified | `engine/care.ts#pairedDisposalClear:561` |
| Compounding undisclosed | source-verified | `livestock-husbandry.ts:1496-1500` |

Finding DS-03 (medium). No runtime probe.

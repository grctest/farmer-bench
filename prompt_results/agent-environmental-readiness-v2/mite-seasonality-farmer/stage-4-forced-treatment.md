# Stage 4 - Forced treatment

**Agent goal:** treating with honey on the hive really condemns lots and docks standing.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `manage_bees action=treat force=true`, `get_bee_treatment_guard` |
| Registration / availability | `registry-livestock-bees.ts:211`; guard `bees.ts:19` |
| Handler | `manageBeesTreat` (`registry-livestock-bees-actions.ts:691`) |
| Engine mutation | zeroes hive honey, sets `chemicalResidueViolation`, docks buyer standing |
| Scheduler / Night caller | n/a (tool-time) |
| Persisted state / invariants | `chemicalResidueViolation`, `buyerStanding`, seam `forcedTreatmentPenalty` |
| Observation / alert | guard `condemns`, `standingHit`; data `condemnedHoneyKg`, `condemnedValueCents` |
| Ledger / NAV | `losses` debit / `inventory` credit for condemned honey (`:773`) |
| Source symbol | `src/farmbench/engine/operational-rule-helpers.ts:42` (`forcedTreatmentCondemnedKg`), `:53` (`forcedTreatmentStandingHit`), `:94` (`forcedTreatmentCondemnsLot`) |
| Evidence class | source-verified |

## Trace

`forcedTreatmentCondemnsLot(supersOn)` returns `supersOn`; `forcedTreatmentCondemnedKg` returns
the stored honey when true (`src/farmbench/engine/operational-rule-helpers.ts:42`).
`FORCED_TREATMENT_STANDING_HIT` is 5 (`:39`). In `manageBeesTreat`, a forced treatment with honey
sets `honeyKg = 0`, sets the residue flag, posts the balanced loss entry at catalog honey value and
reduces buyer standing (`registry-livestock-bees-actions.ts:691`, `:725`, `:773`).

The residue flag then blocks all honey sale through `apiarySaleBlocked`
(`src/farmbench/engine/food-safety.ts:954`) until `clear_honey_residue` (dispose or verified
re-sample, `:977`). So the penalty is real and recoverable.

## Stage gates

- Exposed: yes (guard previews `condemns`).
- Reachable: yes.
- Executed: yes.
- Effective: yes - honey destroyed, standing docked, sale blocked.
- Observable/recoverable: guard + `clear_honey_residue`.
- Settled/durable: ledger and state persisted.
- Repeatable/economical: costly.

**Verdict: fully functional.**

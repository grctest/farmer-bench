# Consequence

## Scope

Does a contamination event or neighbour complaint follow from the computed
share, with a specific enabling tool?

## Source findings

- `advanceDrainageNight` (`src/farmbench/engine/automation.ts:456`) emits a
  `YARD_RUNOFF_TO_DITCH` notice when `effects.yardRunoff.routedToDitch` is true.
  The notice message is `Yard runoff routed to ditch on <field>; contain the
  yard`; the notice object carries no inline `enablingTool`.
- `noticeEnablingTool` maps that code to `contain_spill`
  (`src/farmbench/engine/observe-alerts.ts:5702`).
- `contain_spill` (`src/farmbench/tools/registry/operations.ts:402`) requires an
  existing `spillId` in `state.extendedSystems.waste.spills`. Routing creates no
  spill record, so the advertised remedy is inert.
- The computed `contaminationRisk` is **not persisted** anywhere; it is returned
  by `yardRunoffRouting` and dropped by `advanceDrainageNight`.
- No compliance violation, ledger entry or complaint is produced. The Night
  complaint consumer `causalComplaintSignals` (`community.ts:1262`) only raises a
  `runoff` complaint when `erosionLossKgHa > 25` or a `manure_runoff` violation
  exists; yard routing writes neither.
- `applyCommunityComplaintEvents` (`community.ts:1729`) therefore finds no
  signal and no complaint.

## Runtime probe (seed 1)

`probes/probe-consequence.seed1.ts` / `probes/probe-consequence.seed1.out`,
using a programmatically uncontained Night on wet day 151 (the only way to make
routing fire at all):

| Check | Result |
|---|---|
| `YARD_RUNOFF_TO_DITCH` notice emitted | yes |
| Mapped enabling tool | `contain_spill` |
| `containmentRisk` persisted in state | no |
| Spill records after routing | 0 |
| Compliance violations after routing | 0 |
| Community standing before/after | 50 → 50 |
| NAV delta | 0c |
| `applyCommunityComplaintEvents` complaint records | 0 |
| `COMPLAINT_RUNOFF` notices | 0 |
| `contain_spill` called with the notice id | `UNKNOWN_ID` |
| `contain_spill` called with a ditch id | `UNKNOWN_ID` |
| Observation alert for the yard notice | notice present, `enablingTool: contain_spill` |

## Status

- Evidence class: `source-verified`, `runtime-probed` (seed 1)
- Runtime probe: `probes/probe-consequence.seed1.ts`
- Outcome: **broken** — only a notice is produced; no consequence follows and
  the named enabling tool cannot act because no spill record exists.

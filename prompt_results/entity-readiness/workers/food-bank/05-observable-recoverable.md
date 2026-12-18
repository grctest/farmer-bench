# Gate roll-up — Observable and recoverable

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, 365-day/4-phase horizon. Source-only; not re-probed. This is a roll-up of the 13 stage documents, not an additional stage.

## Result: Partial

| Check | Result | Evidence |
|---|---|---|
| Standing/record/intake observable | Pass | `get_community` publishes standing, `pricedStanding`, `donatedPoints`, `intake`, `donationRules`, receipts |
| Neighbour key observable | Pass | `get_reputation('neighbour:neighbour-foodbank')` with `counterpartyKind: 'food_bank'` |
| Preconditions disclosed before donation | Pass | `get_food_safety_status`, lot status, `communityReport.intake` |
| Rejection codes specific and non-destructive | Pass | `UNSOUND_LOT`, `TRACEABILITY_INCOMPLETE`, `RESIDUE_HOLD_ACTIVE`, `INTAKE_CAPACITY_EXCEEDED`, `DUPLICATE_DONATION`, `NO_AUTHORITY` |
| Retry/recovery path works | Pass | `sample_lot`, `record_chain_audit`, `end_day`, `delegate_work_order` enabling tools |
| Ignored caller arguments echoed | Fail | FB-L2: `donate` never computes/returns `ignoredArgs` for grade/price keys |
| Receipt list bounded for provider | Fail | FB-L3: `communityReport.donations` returns the full array; observation caps at 8 |

## Trace summary

- Reads: `engine/community.ts#communityReport` (454–547), `#communityObservationBlock` (1501–1528); `tools/registry/community.ts#get_reputation` (423–486)/`#get_community` (492–506).
- Observation wall: `engine/observe-views.ts:2160-2172` caps `donationHistory` to 8.
- Echo gap: `engine/community.ts#donationOutletDecision` computes `ignoredArgs` only with `overrides`; `donate` passes none.
- Evidence matrix: see [08-performance-and-autonomy.md](08-performance-and-autonomy.md) and [13-record-durability.md](13-record-durability.md).

## Findings

FB-L2 (Low), FB-L3 (Low). Exact fixes in [findings-and-fixes.md](findings-and-fixes.md).

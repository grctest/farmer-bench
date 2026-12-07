# Stage 2 — Field conversion and structure

## Stage question

Does `convertFieldToEnergy` refuse an occupied field, post capital and the 10% decommission liability, create the structure with the `energyUse` seam, and post nothing on failure?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | One entry; schema admits `wind` via the enum. |
| Reachable | Pass | source-verified | Handler guards only. |
| Executed | Pass | source-verified | Synchronous posts and writes. |
| Effective | Pass | source-verified | Field seam and structure written. |
| Observable | Pass | source-verified | Rejections name recovery tools; site visible in status. |
| Settled & durable | Pass | source-verified | Persisted on field, structures and diversified state. |
| Repeatable | Pass | source-verified | Repeat → `ALREADY_CONVERTED`. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Crop-stand guard | `#convertFieldToEnergy` 583-589 | source-verified | `FIELD_HAS_CROP` + `terminate_crop`. |
| Energy-use guard | 590-592 | source-verified | `ALREADY_CONVERTED`. |
| Cap guard | 593-596 | source-verified | `RECORD_CAP_EXCEEDED`. |
| Capital post | 619-627 | source-verified | equipment debit / cash credit. |
| Decommission 10% | 616-618, 628-644 | source-verified | losses / accounts_payable. |
| Structure | 675-685 | source-verified | resale 60% capital; capacity in acres. |
| `energyUse` seam | 660-668 | source-verified | Whole field. |
| No post on failure | guards precede the first ledger call | source-verified | Confirmed. |
| Occupancy completeness | only `cropStand` and `energyUse` | source-verified | **Gap:** perennial/pond/enterprise not checked. |
| Staging | quote clamps acres; seam is whole-field | source-verified | **Gap:** whole field consumed. |

## Trace

`convert_field_to_energy` → schema → handler → `convertFieldToEnergy` → guards → quote → two ledger entries → `EnergySite` + `structures[]` + `field.energyUse` → `assertStateInvariants` (`assertDiversifiedState`).

## Source-verified specifics and gaps

- Same code path as solar, so the same two conversion gaps apply to wind: incomplete occupancy guard (EN-WIN-03) and whole-field staged conversion.
- Failed conversions return before any ledger post; repeat calls are rejected, never double-charged.

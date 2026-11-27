# Stage 08 — Setbacks and environmental gates

**Gate bottom line:** FAIL on the applicable data-producer gate.

Read the whole loop as: one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — No dedicated tool; the gate runs inside `irrigate_field` / `schedule_irrigation` via `assertIrrigationOrderGates` and inside settlement.
- **Reachable** — Order-time gate computes `setbackUnknown` when all three distances are undefined and appends `setback_unknown:state_distances_required` (`field-work-irrigation-gates.ts:117-140`).
- **Executed** — `fieldWaterSetbackCheck` checks well<30 & >15 mm, water<10 & >20 mm, house<15 & >25 mm and returns efficacy 0.7 on breach (`water-rights.ts:1035-1071`).
- **Effective** — Settlement multiplies deliveryFactor by `setback.efficacyFactor` (`water-rights.ts:1186-1199`); repeat breaches escalate to `community_complaint` at order time (`field-work-irrigation-gates.ts:97-127`).
- **Observable** — The unknown-distance warning is visible on the order result; a real breach warning is unreachable without seeded distances (WF-02).
- **Settled** — Efficacy would change persisted soil water; because breach is always false, settlement uses 1.0 for every field.
- **Repeatable** — No source writer exists in `scenario.ts`, `facade.ts`, `catalog/parcels.ts` or `catalog/data/parcels.json`.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Thresholds and efficacy match the prompt | `water-rights.ts#fieldWaterSetbackCheck:1035-1071` | source-verified | PASS |
| Consumed at order and settlement | `field-work-irrigation-gates.ts:85-141; water-rights.ts:1186-1199` | source-verified | PASS |
| Unknown distances produce an explicit warning | `field-work-irrigation-gates.ts:117-140` | source-verified | PASS (prior silent-gap fixed) |
| Distance producer absent | `field-state.ts:189-191; no scenario/catalog assignment` | source-verified | FAIL — WF-02 |

## Findings raised in this stage

- **WF-02 (Medium)** — The setback gate is live at order and settlement but its three distance inputs have no producer See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.

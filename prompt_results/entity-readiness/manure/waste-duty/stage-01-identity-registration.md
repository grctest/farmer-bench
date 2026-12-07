# Stage 1 - Identity and registration

## Verdict: fully functional

Waste duties are a first-class enumerated set with a regulation linkage and a
price per duty. There is no registration step: duties exist in state once the
waste seam is present.

## Evidence matrix

| Gate | Surface | Value | Source | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | `WASTE_DUTY_KINDS` | 11 duties | `waste-system.ts:92-104` | source-verified |
| Exposed | `WASTE_DUTY_REGULATIONS` | regulation + requirement per duty | `waste-system.ts:758-810` | source-verified |
| Effective | `DUTY_COST_CENTS` | 1,500-350,000 ¢ per duty | `waste-system.ts:110-122` | source-verified |
| Effective | base spill penalty | `WASTE_SPILL_BASE_PENALTY_CENTS = 500` | `waste-system.ts:45` | source-verified |
| Reachable | state seam | `state.extendedSystems.waste` optional | `waste-system.ts:447-448` | source-verified |

## Trace

- The prompt's premise that `WASTE_DUTY_REGULATIONS` is loaded via
  `MANURE_STORAGE_KINDS` is false: duties are keyed by `WasteDutyKind`, and the
  regulation table is a separate domain string map (`waste-system.ts:751-810`)
  -> WD-08.
- `wasteDutyRegulation` is used by `wasteInspectionOutcome` to attach regulation
  refs to a sample, so the linkage is live, not decorative.
- The `manure_storage` duty exists in the table but is never enforced
  (see stage 4 and WD-04).

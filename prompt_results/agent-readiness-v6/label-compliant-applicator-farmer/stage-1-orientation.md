# Stage 1: orientation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Label table and REI modes are readable before booking | `get_crop_protection_label`, `get_field_status`, `get_observation`, `get_drift_risk`, `scout_field` | Published read-only via w3/info-advice registries | n/a (read-only) | n/a | `field.rei`, label catalog | `reiModes` published (`w3-read-tools.ts:252`); remaining REI ticks in `observe.ts:342-344` | n/a | application-constraints.ts#CROP_PROTECTION_LABELS, foundation-seams.ts#REI_OVERRIDE_MODES | source-verified |
| Derived legal context exists but caller values win | n/a (helper) | `sprayLegalContextWithBuffer` builds legal context from state + callers | Feeds both block checkers | n/a | Active stamp on field (`plantBackAppliedDay`, `rei.untilTick`) | No dedicated legal-context observation | n/a | work-order-planning.ts:389-483 | source-verified |
| Scouting / resistance visible before booking | `scout_field`, `get_field_status` | Registered; auto-resistance gate at booking | Booking refuses extreme same-mode resistance | Night inspection consumes violations | `sprayRateByProduct`, scout records | Warnings in tool result | priced spray standing multiplier | field-work-resistance.ts#sprayThresholdBlock | source-verified |

## Complete source trace

Orientation reads are live: the label table (`CROP_PROTECTION_LABELS`) and `REI_OVERRIDE_MODES` are exported to read tools, and `buildObservation` publishes remaining REI ticks from `field.rei.untilTick`. `sprayLegalContextWithBuffer` derives harvest day, REI hours, plant-back elapsed days and nearest-sensitive distance from state, then overlays any numeric caller values; the derived values are therefore not state-authoritative (L-02). Scouting status and per-zone spray history are readable and feed the resistance gate at booking, but no single observation exposes the complete legal booking context before a call.

## Stage findings

- L-02: legal context is derived from state but caller-overridable; no dedicated authoritative read.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)

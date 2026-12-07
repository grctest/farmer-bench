# Stage 1 — Orientation

Reads that must disclose crop/stage, inventory, rate units, wind, buffer distance, bloom/pollinators, PHI/REI/plant-back clocks and resistance **before** an application is booked.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_crop_protection_label` registered once, domain `observe`, phase `*` (`src/farmbench/tools/registry/w3-read-tools.ts:221`) |
| Reachable | Pass | Phase `*`, read-only; `get_field_status`, `get_observation`, `scout_field` registered (`src/farmbench/tools/registry/field-work.ts:681`) |
| Executed | Pass | Handler returns label table + stage ladder + REI modes, scoped by optional `productId`, `UNKNOWN_ID` otherwise (`w3-read-tools.ts:231-259`) |
| Effective | Pass | Same `CROP_PROTECTION_LABELS`/`protectionProductLabel` constants the gate consumes (`src/farmbench/engine/application-constraints.ts:696`, `:804`) |
| Observable | Pass | Pre-booking drift read refuses with `enablingTool: get_drift_risk` (`src/farmbench/tools/registry/field-work.ts:374-398`) |
| Settled | n/a | Read-only; no state mutation |
| Repeatable | Pass | Pure read derived from constants + state |

## Per-stage trace

- **Tool / schema:** `get_crop_protection_label` (`productId`/`product_id` optional). `spray_field` is the enabling write tool (`field-work.ts:352`).
- **Registration / availability:** one entry in `w3ReadToolEntries`; no availability predicate (always visible).
- **Handler:** `cropProtectionLabelTool` (`w3-read-tools.ts:221-261`).
- **Engine mutation:** none.
- **Scheduler / Night caller:** none; read path.
- **Persisted state / invariants:** none.
- **Observation / alert:** response carries `enablingTool: spray_field` (`w3-read-tools.ts:256`).
- **Ledger / NAV:** none.
- **Source symbols:** `[[src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries]]`, `[[src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS]]`, `[[src/farmbench/engine/application-constraints.ts#protectionProductLabel]]`.
- **Evidence class:** source-verified.

## Notes

Wind is read from `dailyWeather` inside the booking gate, not from a separate field-weather tool; buffer distance falls back to `field.distanceToWaterM` when no neighbour is nearest. Both are provisional magnitudes (see stage 2 and stage 4).

**Stage verdict: Fully functional** (read/observability surface).

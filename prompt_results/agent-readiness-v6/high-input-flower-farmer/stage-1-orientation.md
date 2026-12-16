# Stage 1 — Orientation

**Verdict: fully functional.** Covered acres, climate, crop compatibility, bloom alerts and enabling tools are visible before capital is committed.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_protected_structure_status`, `get_climate`, `get_field_status`, `get_observation`, `get_profit_levers` | source-verified |
| Reachable | pass | read-only | source-verified |
| Executed | pass | structure/readout paths read persisted structures and climate; observations derive bloom and pest alerts | source-verified |
| Effective | pass | covered acres, greenhouse climate setpoints, frost buffer and compatibility readouts | source-verified |
| Observable | pass | `domainObservationAlerts` (`observe-alerts.ts`) with enabling tools | source-verified |
| Settled | n/a | read-only | source-verified |

## Trace

- Tools: `get_protected_structure_status`, `get_climate`, `get_field_status`, `get_observation`, `get_profit_levers`.
- Engine read: `frostBufferC` (`protected-cultivation.ts:93`), `protectedYieldFactor` (127), `greenhouseDiseaseFactor` (`greenhouse-climate.ts:207`), `flowerEnterpriseObservation` (`flower-enterprise.ts:927`).
- Persisted state: protected structures, greenhouse climate, field stand, apiary.
- Observation: bloom, hive, disease and expiry alerts.
- Ledger/NAV: structure value in NAV (no flower bucket, HI-1).

## Notes

Bloom siting advice (`assess_hive_siting`) and the bloom-spray hive risk are exposed through observation, so the agent sees pollination risk before placing hives.

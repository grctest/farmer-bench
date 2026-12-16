# Stage 1 — Identity, catalog and discovery (field zones)

Verdict: **Fully functional** [source-verified].

- Zones are per-field state (`field.zones`), 1–6, each with soil and `yieldPotentialPct` 0–200, 0.01 acre tolerance, enforced by `assertFieldZones`; `createFieldZones` seeds `zoneHistories` from existing histories (`withFieldZoneHistories`).
- `get_field_status` and the `realism_v1` zone readers expose them; absent zone keys keep `standard` runs byte-identical.
- Trace: `src/farmbench/engine/field-zones.ts`, `tools/registry/observability.ts`.

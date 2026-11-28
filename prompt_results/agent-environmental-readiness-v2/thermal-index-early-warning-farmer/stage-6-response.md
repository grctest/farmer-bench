# Stage 6 — Response (thermal early warning)

## Intent

The prompt asks whether warning-driven actions mutate herd state before damage occurs.

## Verified implementation

- Mitigation seams are persisted and consumed by the tick: `herd.shelterKind`, `ventilationAirflowHours`, and heated troughs change the next-tick cold/heat load (`livestock-tick.ts:207-249`). `source-verified`.
- Hot-weather alerts point to `manage_livestock action:shelter` (`observe-alerts.ts:1183,1213`). `source-verified`.

## Verdict

**Works.** Responses mutate real persisted state and change next-tick loss; the gap is delivery (F1), not the mutation itself.

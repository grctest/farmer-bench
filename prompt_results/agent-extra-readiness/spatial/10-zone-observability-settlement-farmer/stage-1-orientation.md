# Stage 1 — Orientation

Under realism, does the agent see the field's zones and their crop state before it acts?

**Verdict: Functional.** Zone ids, acres and stand data are readable before any zone operation.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `get_zone_detail` (paginated per-zone soil/stand/prescription/progress) and `get_field_status`. |
| Reachable | observe domain, phase `*`, read-only (`tools/registry/observability.ts:1186-1191`). |
| Executed | Read path over `field.zones` (realism) or `field.managementZones`. |
| Effective | Returns the live zone record, not a cached copy. |
| Observable | Zone `cropId`, `yieldPotentialPct`, pest/disease, scouting, progress. |
| Settled | Read-only. |
| Repeatable | Deterministic paging. |

## Stage trace

- **Tool/schema:** `get_zone_detail`, `get_field_status`.
- **Registration/availability:** observe domain, phase `*`.
- **Handler:** `observability.ts` zone loop (`:1228-1262`).
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** reads `field.zones` first, then management zones.
- **Observation/alert:** per-zone detail with cursor/limit 25.
- **Ledger/NAV:** none.
- **Source symbols:** `src/farmbench/tools/registry/observability.ts#get_zone_detail`.
- **Evidence class:** source-verified.

Zone ids discovered here are the same `zoneId`/`zones[]` scopes accepted by plant/harvest tools
(`tools/registry/field-work.ts:227-246`).

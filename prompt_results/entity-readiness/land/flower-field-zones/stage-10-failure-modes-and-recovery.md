# Stage 10 — Failure modes and recovery

**Stage verdict:** Most guards specific and non-destructive; cut provenance guard missing (**source-verified**).

| Guard | Source | Evidence |
| --- | --- | --- |
| Zone count out of bounds | `field-zones.ts#assertFieldZones` | source-verified |
| Wrong crop / missing seed lot | `crop-zones.ts#validateZonePlant`; handler codes | source-verified |
| Zone not mature / rain / frozen | `crop-zone-commit.ts:329-338` | source-verified |
| Cut counter outside 1–4 / parity violation | no parity guard | **F-07** — source-verified |
| Bushel fallback attempt | `crop-zones.ts:1001-1006` refuses test weight | source-verified |
| Duplicate/forged lot id | id is derived, not caller-supplied; no cut ordinal | **F-07** — source-verified |
| Stale zone after disposal | zone lookup by id; missing zone returns unchanged state | source-verified |
| Invariants hold across retry | `assertStateInvariants`; no zone cut-specific invariant | source-verified (partial) |

**Trace:** each guard returns a specific code with unchanged state and a disclosed next tool. No path mints a lot for a blocked zone; a queued order remains activatable.

**Findings:** [F-07](../findings-and-fixes.md), [F-08](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `scoring.ts#computeNav`. No dispatcher probe, live provider, `bun test` or full suite was run.

# Stage 1 — Orientation (precision agronomy)

**Verdict:** Exposed and reachable. Field/zone truth, climate and information freshness are observable; the value-of-information tool is explicitly descriptive, so the agent cannot see a priced decision seam (F08-02).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Field status visible | `src/farmbench/tools/registry/observability.ts` (`get_field_status`) | source-verified | pass |
| Zone detail visible | `src/farmbench/tools/registry/observability.ts` (`get_zone_detail`) | source-verified | pass |
| Climate and advice visible | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/engine/info-network.ts#adviceObservation:315` | source-verified | pass |
| Information portfolio | `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries:68` | source-verified | advisory-only (F08-02) |
| Observation projection | `src/farmbench/engine/observe.ts#buildObservation:2377` | source-verified | pass |

## Complete trace

- **Exposed:** each read tool has one registry entry under `TOOL_REGISTRY`; provider-visible domains; no shadow duplicate found by direct registry grep.
- **Reachable:** read tools are phase-open and require no enabling capital; active-domain gating is the only gate.
- **Executed:** `invokeTool` routes to the read handlers; no mutation expected.
- **Effective:** returns persisted field/zone/information state, not caller labels; `adviceObservation` derives from installed info products.
- **Observable/recoverable:** `get_observation` surfaces freshness, sensor coverage and trial confidence; rejection paths are non-destructive.
- **Settled/durable:** read-only; no ledger/NAV mutation.
- **Repeatable/economical:** idempotent reads; usable on any tick of the 365-day horizon.
- **Finding link:** F08-02 — the portfolio summary is labelled "descriptive only" in source (`info-value.ts:73`), so no priced expectation is disclosed.

Verdict: partially functional (orientation itself passes; the missing information-to-yield seam is carried into stages 2 and 7).

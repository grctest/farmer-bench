# Stage 05 — Volume, energy and stage weights

**Gate bottom line:** PASS with economic caveat

one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `irrigate_field` / `schedule_irrigation` accept `mm`, `growthStage` and `uniformityPct`.
- **Reachable** — Feasibility gates precede accounting; the current stage weight is visible via `irrigationWindowAdvice` on `get_water_status`.
- **Executed** — `irrigationVolumeLitres` uses `LITRES_PER_ACRE_MM = 4,046.8564224` (`water-rights.ts:60,499`); `irrigationEnergyKwh`, `irrigationEnergyCostCents` and `irrigationStageWeight` (`:537-558`) run at completion.
- **Effective** — `appliedMm` is clamped by right and capacity; `deliveryFactor = stageWeight × uniformityFactor × setback.efficacyFactor`; effective mm changes soil water and energy cents come from the persisted right tariff (`water-rights.ts:1175-1247`).
- **Observable** — `IRRIGATION_CAPACITY_CLAMPED` discloses a requested-vs-deliverable gap (`:1135-1158`).
- **Settled** — One energy posting per completion; right usage is booked in ML from pumped volume.
- **Repeatable** — Capacity and right guards fail closed; no dispatcher season was run, so the margin is not established.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Litre and stage-weight constants | `water-rights.ts:60,499,537-558` | source-verified | PASS |
| Field water and energy change from persisted tariff | `water-rights.ts:1175-1247` | source-verified | PASS |
| Clamp is disclosed | `water-rights.ts:1135-1158` | source-verified | PASS |
| Per-entity economic margin | `no authorized dispatcher probe` | committed-artifact | NOT VERIFIABLE — WF-08 |

## Findings raised in this stage

- **WF-08 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.

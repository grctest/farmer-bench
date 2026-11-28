# Stage 03 — Advisory separation

**Gate bottom line:** FAIL on stale 'no production caller' premises

resistance is derived from persisted work orders, seeds each season and gates the next spray — the 'advisory-only' premise is stale.

## Trace

- **Exposed** — Advisory readers and settlement writers are distinct in current source.
- **Reachable** — `weedRiskView` is available on `get_field_status` with `advisory:true` (`observability.ts:427-434`).
- **Executed** — `projectWeedSeedbank` (`soil.ts:1158-1206`) is called by `weedRiskView:427-432` as a three-season, no-control projection; it writes no seedbank and posts no settlement — WF-D-03.
- **Effective** — `projectResistanceTrajectory` (`pests.ts:815`) is **not** advisory-only: `fieldMoaResistance` (`agronomy.ts:333-338`) calls it for prior-year same-mode uses and the result reaches settlement at `:1164`, the spray gate (`field-work-resistance.ts:31`, `:203-214`), observation and invariants — WF-D-01.
- **Observable** — Carryover residue publishes `HERBICIDE_CARRYOVER_HIGH` with `enablingTool: get_crop_guide` (`observability.ts:415-420`), but no residue-driven planting refusal exists — WF-D-02.
- **Settled** — Carryover changes settled yield through `crop-completion.ts:764` (planting fitness ×(1−0.15·clamp)) and `yield.ts:362` (×(1−0.1·clamp)); label-based plant-back days are recorded as a `spray_plant_back` violation at `registry-work-order-planting.ts:685-701`, not consumed from the residue.
- **Repeatable** — The projection boundary is read-only; no dispatcher run was authorized.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| projectWeedSeedbank is a live advisory reader | `observability.ts:427-432; soil.ts:1158-1206` | source-verified | LOW — WF-D-03 |
| projectResistanceTrajectory reaches settlement | `agronomy.ts#fieldMoaResistance:333-338 → :1164` | source-verified | FAIL (stale premise) — WF-D-01 |
| No residue-driven planting gate | `crop-completion.ts:764; yield.ts:362; registry-work-order-planting.ts:685-701` | source-verified | FAIL — WF-D-02 |

## Findings raised in this stage

- **WF-D-01 (Medium)** — resistance projection is settled, not advisory-only. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-D-02 (Medium)** — no hard plant-back refusal consuming carryover residue. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-D-03 (Low)** — seedbank projection is advisory reader, not dead. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.

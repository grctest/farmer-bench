# Gate 4 — Effective

**Verdict: Pass** [source-verified]. No runtime probe; latency arithmetic source-derived only.

| Variable | Intended change | Current source reality | Symbol | Class |
|---|---|---|---|---|
| Crop/soil state | Work orders change stands and soil | Completion handlers settle plant/till/spray/fertilize/lime/harvest and residue/N | `crop-operations.ts#applyFieldOperationCompletion`; `crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Crop observations | Scouting updates field record | `field.scoutingHistory` bounded write | `field-work.ts#scout_field:915–955` | source-verified |
| Soil moisture | Irrigation adds only deliverable mm | Burst/right/capacity gates then soil water write and electricity posting | `water-rights.ts#applyIrrigateCompletion:1726–1877` | source-verified |
| Soil test truth | Direct action, 1–3 business-day latency, no instant answer | Record persisted with `availableAt`; analytes withheld from reads until due; nitrate credit applied only when available | `soil-test.ts#createSoilTestRecord:353–437`, `#soilTestResultAvailable:441–449` | source-verified |
| Wages / economics | Banded pay, ramp/vague inefficiency, fatigue lost capacity | All priced through hours/pay/capacity; no caller-controlled economics | stage 2, 4, 6, 12 traces | source-verified |
| Sale outlets / gates | Same gates on every outlet | Out of entity scope except where a field work order depends on them; work-order completion uses one authority per effect | crop-operations / market-sale-paths | source-verified |

No finding at this gate. FW-05 (date-gated vs Night-resolved result) is a documentation/design nuance, not an effectiveness defect. See [stage-09](stage-09-duties-and-state-interactions.md).

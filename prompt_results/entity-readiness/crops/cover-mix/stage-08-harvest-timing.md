# Stage 8 — Harvest timing: right, "too early", "too late"

**Stage question:** For a terminated cover, is the spring termination window published, does termination bond a machine or labour and change soil/residue state, and is grazing a real alternative?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Partial | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Termination window published (spring, day 60-151) | `src/farmbench/tools/registry/observability.ts` (`terminationWindow`), `src/farmbench/engine/observe-views.ts` ~2855-2861 | source-verified | confirmed |
| Window is not enforced by the terminate tool | `src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder` (only stand eligibility, no day gate) | source-verified | **CM-10 (Low)** |
| Termination requires a work order with a machine/operator binding | `src/farmbench/engine/scheduler/machine-capability.ts` ~309, ~530 (`terminate_cover` in machine paths) | source-verified | confirmed |
| Termination deposits residue and N | `src/farmbench/engine/crop-operations.ts#applyCoverTermination` | source-verified | confirmed |
| Service credit is granted in full regardless of biomass at termination | `applyCoverTermination` posts `COVER_MIX_SERVICE_CREDIT_CENTS_AC × acres` whenever a cover stand terminates and the field-year watermark is clear | source-verified | **defect (CM-03, High)** |
| N credit scales with biomass (too-early penalty) | `applyCoverTermination` (`biomassFraction` into `38 × 1.12085 × fraction`) | source-verified | confirmed |
| Grazing is an alternative with manure/biomass effects | `src/farmbench/engine/intercropping.ts#grazeCoverCrop` | source-verified | confirmed |
| Grazing unreachable without a herd | `src/farmbench/tools/registry/intercropping.ts` line 53 | source-verified | CM-07 |
| Late termination delays the following crop | shared phase clock / planting window | source-verified | confirmed (by calendar) |
| Seed-set/regrowth risk after late termination is modelled | no explicit weed conversion on late termination; stand is removed | source-verified | **partial** |

## Trace

Stand reaches spring regrowth → `get_field_status` shows the window and `nextTool: 'terminate_crop'` → `terminate_crop` creates a `terminate_cover` work order (machine/operator bound) → scheduler completes it → `applyCoverTermination` removes the stand, banks N (biomass-scaled), residue and the flat 0.85 seedbank factor, and posts the service credit once per field-year.

## Gaps

- CM-03: "too early" termination is penalised only in the N credit; the headline 5,000¢/ac service credit is full value at any biomass, so terminate-at-emergence is strictly profitable (seed expense fallback is also zero, CM-08). This is the economic exploit the prompt asks to check.
- Late termination becoming a weed is not modelled; the stand is simply removed.
- Grazing is not reachable for a no-herd persona (CM-07).
- No runtime probe.

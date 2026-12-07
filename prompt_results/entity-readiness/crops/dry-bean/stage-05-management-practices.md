# Stage 5 — Management practices: best and worst

**Stage question:** Do dry-bean interventions (seedbed, 105,000 seeds/ac, depth/downforce, residue, scouting, fungicide window, combine/header setup) change persisted state, and do the worst cases fail safely and recoverably?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | plant/spray/harvest/machinery tools |
| Reachable | PASS | source-verified | prerequisites state-derived |
| Executed | PASS (source) | source-verified | handlers mutate stand/soil/spray records |
| Effective | PASS | source-verified | depth, PHI/REI, Sclerotinia protectant, combine settings price |
| Observable & recoverable | PASS | source-verified | blocked orders stay proposed/queued with enabling tools |
| Settled & durable | PASS | source-verified | spray/settings records persist |
| Repeatable & economical | PARTIAL | source-verified | no run |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Seeding depth curve for dry bean | `engine/timing-curves.ts:774` (`SEEDING_DEPTH.dry_bean`) | source-verified | PASS |
| Planter/combine configure checks | `engine/machinery.ts:832` (`checkMachineConfigure`); `tools/registry-work-order-activation.ts:1482` | source-verified | PASS |
| Header mismatch outcome | `engine/machinery-system.ts:919`; `engine/harvest.ts:844` | source-verified | PASS |
| Rock ingestion outcome | `engine/crop-completion-harvest.ts:857` | source-verified | PASS |
| Sclerotinia spray window | `engine/pests.ts:1253-1261`; `engine/crop-completion-harvest.ts:1029-1055` | source-verified | PASS |
| Protectant timing grade | `engine/crop-quality.ts:2045-2070` (`sclerotiniaTimingGrade`) | source-verified | PASS |
| PHI/REI violation stamps the lot | `engine/crop-completion-harvest.ts:648-665` | source-verified | PASS |
| Row-crop mechanical weeding | `engine/application-constraints.ts:860-872` (`ROW_CROP_IDS` includes dry_bean) | source-verified | PASS |
| Replant trigger for dry bean | `engine/timing-curves.ts:522-580` | source-verified | **GAP** |

## Trace

`plant_field`/`spray_field`/`harvest_field`/`configure_machine` → schemas → `applyCropWorkOrderCompletion` / `checkMachineConfigure` → stand, soil, spray record, machine settings → scheduler binds machine/operator → observation → input/spray ledger → invariants.

## Source-verified specifics

- Dry bean is in `ROW_CROP_IDS`, so a row hoe can run; pumpkin is not.
- A missed protectant window downgrades the lot (`sclerotiniaTimingGrade`: value 0.6/sample at pressure ≥0.55 unsprayed versus 0.9–1 sprayed).

## Gaps

- No `REPLANT_TRIGGERS.dry_bean`, so a crusted or thin stand cannot trigger the replant advice/economics path that pumpkin, corn, soybean and others have (Medium, DB-04).
- Residue/tillage compatibility is managed by the shared tillage plan; no dry-bean-specific defect was found.

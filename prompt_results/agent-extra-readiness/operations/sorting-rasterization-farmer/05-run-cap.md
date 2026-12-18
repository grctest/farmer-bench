# Stage 5 — Run cap

**Question:** past `WORK_ORDER_MASK_RUN_CAP` (512), does `onNote` receive
`WORK_ORDER_MASK_FALLBACK_NOTE` and progress fall back to permille bands?

## Design intent

`lat.md/scheduler.md#Coverage encoding and zone commits`: masks are run-length encoded up to
`WORK_ORDER_MASK_RUN_CAP`, beyond which legacy permille bands are used with a logged fallback;
`advanceWorkOrder` emits a stable fallback note through a caller-supplied sink so telemetry stays
a caller decision. Progress stays acres-exact.

## What works — source-verified

- **Constants.** `work-orders.ts:899` `WORK_ORDER_MASK_RUN_CAP = 512`; `:909`
  `WORK_ORDER_MASK_FALLBACK_NOTE = '[work-orders] mask cap exceeded; falling back to permille
  bands'`. `noteMaskFallback` (:917) calls `onNote?.(\`${NOTE}: ${orderId} (${reason})\`)`.
- **Branch is live in `advanceWorkOrder`.** `encodeMaskRuns(grid, mask)` (:1282) feeds
  `if (encoded.length > WORK_ORDER_MASK_RUN_CAP)` (:1283): emits
  `noteMaskFallback(order.id, \`${encoded.length} runs over cap\`, onNote)`, sets
  `doneRuns = permilleBandsForProgress(zones, zoneProgress)` and `maskDetail = 'run-cap'`
  (:1284–1286). Otherwise `doneRuns = encoded`, `maskDetail = 'full'` (:1287–1290).
- **Acres math unchanged by the fallback.** `doneAcres` (:1196–1223), `progressPct` (:1307) and
  `remainingDistanceKm` (:1308) are computed before and independently of the `doneRuns` branch;
  only the map representation changes.
- **The sink is wired in the live scheduler.** `scheduler/index.ts#runScheduler` passes
  `(message) => effects.push({ type: 'emit', code: 'WORK_ORDER_MASK_FALLBACK', message })`
  as the 4th argument to `advanceWorkOrder` (:1124–1130). The adjacent comment (:1116–1118)
  records that this used to be test-only; it is now a live effect.
- **Durable read.** `workOrderCoverageNote` (:1426) maps `maskDetail: 'run-cap'` to
  `{ mapState: 'simplified', reason: 'run-cap', capValue: 512 }`, visible through
  `get_observation`/`get_work_orders` (Stage 1).
- **Reachability.** At `cellM: 1` a grid is up to ~316×316 cells; `encodeMaskRuns` can emit one
  run per worked zone block per row, so a many-zone order with staggered progress can exceed 512
  runs before the cell cap (100000) stops rasterization. `assertCoverageInvariants` rejects
  `doneRuns.length > 512` (:1472), making the fallback mandatory at the boundary.

## Gaps / findings

- **F5 — no committed test drives a real >512-run mask.** `tests/unit/engine/work-orders-zones.test.ts:412–429`
  stamps `maskDetail: 'run-cap'` by hand to test the *view*; `tests/unit/engine/p2-capacity-night-controls.test.ts:638,664`
  uses `cellM: 7` (an unsupported resolution) to trigger the note, so it exercises the
  `unsupported-resolution` branch, not the run-count branch; `tests/unit/engine/enh-slice-19.test.ts:159–173`
  tests `assertCoverageInvariants` against a synthetic 513-run array, not `encodeMaskRuns` from a
  real mask. The live branch could regress silently. (These files were inspected, not executed —
  committed-artifact evidence.)
- The note is a transient effect; the durable `maskDetail`/`coverageNote.reason` is the reliable
  agent-visible signal. If an effect stream is trimmed, only the durable read remains.

## Fix

- Add a bun script probe (in a report/script location, **not run in this audit**) that builds a
  multi-zone order at `cellM: 1`, advances it so the encoded mask exceeds 512 runs, and asserts:
  `onNote` contains `WORK_ORDER_MASK_FALLBACK_NOTE` with reason `runs over cap`,
  `coverage.maskDetail === 'run-cap'`, `doneRuns` equals `permilleBandsForProgress(...)`, and
  `doneAcres`/`progressPct` equal the acres-exact values.
- Keep the live effect sink; optionally persist the note's reason text as a bounded field so the
  agent does not depend on the transient effect alone.

## Evidence

source-verified: `work-orders.ts#advanceWorkOrder` (:1282–1290) with live caller
`scheduler/index.ts:1120` and effect sink (:1124–1130). Committed-artifact test inventory above.
No runtime probe.

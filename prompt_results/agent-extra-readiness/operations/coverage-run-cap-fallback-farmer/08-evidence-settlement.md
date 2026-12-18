# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year show the cap-driven fallback and held invariants in
sealed coverage state, or is it cosmetic?

**Verdict: the sealing is real for the reachable cases; the "run-cap-driven" part is not
producible through the public tool surface, so that half of the evidence cannot exist.**

## What works (source-verified)

- **Notice evidence:** the live scheduler routes `onNote` into an `emit` effect with
  code `WORK_ORDER_MASK_FALLBACK` (`scheduler/index.ts:1124–1130`); `effects.ts#applyEffect` case
  `'emit'` (:165–182) appends a `state.notices` row with day/year/phase from the clock. The
  dashboard filters these notices explicitly (`coverage-receipt.tsx:195–197`) and the agent can
  read them with `get_notices` / `get_observation`. The notice message carries the reason suffix,
  so sealed evidence can distinguish cell-cap from unsupported-resolution *if the agent parses
  the reason*.
- **Order evidence:** `advanceWorkOrder` persists `coverage.maskDetail` (`, 'run-cap'|'cell-cap'|
  'unsupported-resolution'|'full'|'unavailable'`) and `coverage.doneRuns` on the returned order
  (:1309–1321); `workOrderCoverageNote` projects it into a bounded reason/capValue note
  (:1426–1452). `get_work_orders` (`registry/observe.ts:450–469`) returns raw orders including
  terminal ones, so the reason survives completion in the sealed state even though
  `get_observation` drops terminal orders (Stage 6 / F4).
- **Invariant evidence:** the state invariant hub re-checks coverage on every validated commit
  (`invariants.ts:178–187`) and the dashboard publishes a fresh `coverageInvariants` pass/fail
  from live state (`_elysia/.../observation.ts:6047–6072`). `lat.md/simulation.md#Farm state and
  invariants` documents that the hub runs at night close and on snapshot reads.
- **Progress/settlement evidence:** `doneAcres` is authoritative and acres-exact on both the
  cell-mask and permille paths (:1307, :1334–1344); `zone-commit.ts#applyZoneCompletion` composes
  `zoneFactor(f, zoneAcres/orderAcres)` effects and stamps idempotent commit bits (:57–87), so
  replay cannot double-apply. Commit effects are carried into the next state by
  `zoneFieldState` (`scheduler/index.ts:1528–1543`).
- Committed artifacts (inspected, not run): `tests/unit/engine/work-orders-zones.test.ts:680–763`
  covers the 40-acre cell-cap end-to-end case (null grid, note, permille bands, `maskDetail:
  'cell-cap'`, `mapState:'unavailable'`, exact `doneAcres`, invariants held);
  `p2-capacity-night-controls.test.ts:625–660` covers the live scheduler note emission. These are
  source artifacts only; no test was executed in this audit.

## Gaps

- The run-cap half is cosmetic as evidence: no live order can exceed 512 encoded runs (Stage 4),
  so a sealed run can only show `cell-cap`, `unsupported-resolution` (also not producible from
  the public `cellM` parser, which clamps to 1/5/10) or the non-cap acres disagreement. A
  fixed-seed year cannot demonstrate "run-cap-driven fallback" without a crafted state or a new
  live path.
- Because the note text conflates causes (F3), sealed notice evidence requires string parsing of
  the reason suffix rather than a typed field; the typed `reason` lives on the order, not the
  notice.
- **Runtime not re-probed:** per the operator instruction, no `--seed 1` dispatcher/script probe
  and no tests were run. The "sealed year" claims above are static file/symbol evidence, not an
  executed observation.

## Fix

- Once F1 is fixed (reachable run cap), add a `--seed 1` script probe that creates the wide order,
  drives it through `invokeTool`/`end_phase`, and asserts: `WORK_ORDER_MASK_FALLBACK` notice with
  run-cap reason, `maskDetail:'run-cap'`, permille `doneRuns`, exact `progressPct`, and
  `coverageInvariants:'pass'` in the sealed observation.
- Put a typed `reason`/`capValue` on the emitted notice payload (not just free text), and keep a
  bounded terminal-order coverage receipt in `get_observation` so the sealed cause is visible
  without falling back to raw `get_work_orders`.

**Evidence:** source-verified and committed-artifact (files inspected only; runtime not re-probed).

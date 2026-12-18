# Stage 8 — Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: `docs/reference/scripted-year-baseline.json`;
runtime-probed: none (fixed-seed dispatcher probe skipped by operator order).

Question: does a fixed-seed 365-day year produce observable evidence that purchases
rebind slots and raise throughput, or is capacity cosmetic?

## What works

- **Capacity is observable every phase.** The observation `capacity` slice
  (`src/farmbench/engine/observe-views.ts:5323-5336`, typed at
  `src/farmbench/engine/observe.ts:2715-2722`) and `get_action_capacity`
  (`src/farmbench/tools/registry/scheduler.ts:190-336`) are both state-derived on
  each call.
- **Purchases settle through the ledger.** `buy_machine` posts an equipment/cash
  pair (`src/farmbench/tools/registry/machinery.ts:1250-1267`) and persists the new
  machine (`:1268-1280`); `hire_worker` persists an employed worker
  (`src/farmbench/tools/registry/labor.ts:622-645`). Both are real state mutations
  that the derivation reads (stage 4), so a paired snapshot would show different
  `phaseCapacity` inputs (`capacity.ts:457-504`).
- **The committed reference year exercises the public tool surface.**
  `docs/reference/scripted-year-baseline.json` records scenario outcomes and NAV/
  profit metrics, checked by `scripts/check-reference-year.ts`; a wiring regression
  in the tool/dispatch path would drift it.
- **Work completed after dispatch settles** via `recordCompletedWorkOrder` and the
  fuel/wear ledger in `src/farmbench/engine/scheduler/index.ts:2537-2560`, so
  throughput is not cosmetic once it dispatches.

## What is broken or missing

- **No isolated rebind evidence artifact (finding L4).** The reference year reports
  NAV/profit, not slots or a paired ±1-machine comparison; the `metric` entries in
  `docs/reference/scripted-year-baseline.json` are `nav`/`profitCents`. A capacity
  regression that still produced the same NAV could pass unnoticed.
- **No per-phase dispatched/settled history on the wire (finding M1).** The agent
  can read current slots and queue depth but cannot reconstruct how many orders
  dispatched or completed in a phase, so it cannot compare before/after throughput
  from tool-visible signals alone.
- **This re-run did not re-probe runtime.** Per operator constraint no fixed-seed
  dispatcher probe was executed; the conclusion that the central guarantee holds
  rests on static file/symbol chains, not on an observed `--seed 1` before/after
  result.

## Fix

- Add a focused paired scripted scenario (same seed, baseline vs +1 delivered
  machine / +1 hand) that reports `phaseCapacity`, `dispatchSlots`, dispatched and
  settled counts per phase, and commit its artifact next to
  `docs/reference/scripted-year-baseline.json`.
- Add per-phase funnel fields to `get_action_capacity`
  (`src/farmbench/tools/registry/scheduler.ts:265-334`) sourced from
  `src/farmbench/engine/scheduler/index.ts:2528-2560`.
- If runtime verification is later authorized, run the `--seed 1` before/after
  dispatcher probe this audit was instructed to skip, and record the observed
  slot and completion counts.

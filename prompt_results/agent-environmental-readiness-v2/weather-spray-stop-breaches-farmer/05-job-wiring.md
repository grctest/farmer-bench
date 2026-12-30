# 05 — Job wiring (crop-operations and crop-interventions)

**Question:** are the stop rule, drift complaint and breach penalty genuinely wired inside
the real spray work-order loop, not just exported helpers?

## What works

- Booking: `spray_field` in `src/farmbench/tools/registry/field-work.ts:345-420` creates a
  `spray` work order via `createSprayWorkOrder` (`registry-work-orders.ts:2100-2480`), which
  extracts the ticket (`extractSprayTicketFields`, line 2172), evaluates the label check,
  and persists `stopRule`, `bufferM`, `mapRef`, `rateCardId`, `readBack` into the order
  effect data (`sprayTicketEffectFields`).
- Scheduler: `runScheduler` calls `strictStopRuleBreach` before charging work
  (`src/farmbench/engine/scheduler/index.ts:1086`) and on activation (line 1440). A breach
  pauses the order with `paused_weather` / `pausedReason: STOP_RULE_BREACHED` and emits a
  `STOP_RULE_BREACHED` effect whose message says "reschedule or raise the ticket cutoff then
  resume_work_order" (`scheduler/index.ts:1086-1100`).
- Completion: `applyCropWorkOrderCompletion` routes `effectData.kind === 'spray_field'` to
  `applySprayWorkOrder` (`src/farmbench/engine/crop-completion.ts:1771-1772`), which calls
  `applySprayWorkOrderCore` (`crop-operations.ts:866`). That function:
  - computes label buffer, drift deposit and washoff from the same helpers used by the label
    checker (`crop-operations.ts:1068-1140`),
  - posts the stop-breach rebook debit and notice (`crop-operations.ts:1276-1335`).
- Resume: `resume_work_order` (`src/farmbench/tools/registry/scheduler.ts:1317`) moves a
  paused order back to `active`; the next scheduler pass re-evaluates the stop rule and
  re-pauses it (probe `probes/probe-job-wiring.seed1.out`: resume `OK` → `active` → next
  pass `paused_weather` / `STOP_RULE_BREACHED`).
- `probes/probe-breach-pricing.seed1.out` proves the completion wiring end-to-end: a booked
  order completed through `applySprayWorkOrder` posts the 3,000 c debit and notice.

## What is broken or missing for an AI agent

1. **The stop-rule gate is opt-in.** As in stage 2, `strictStopRuleBreach` requires
   `order.strictTicketPolicy === true`. A work order created with a stop rule but without
   `strict: true` is active and completes through the cutoff; the completion still charges
   the breach. The prompt's "are stops enforced inside the actual spray loop" answer is
   therefore **partial**: enforced on the strict path, advisory on the default path.

2. **PPE gate is bypassed by scheduler auto-activation and resume.** `spray_field` returns
   `QUEUED` with `queuedReason: PPE_REQUIRED` and `enablingTool: 'buy_ppe'` when
   `sprayPPEStocked` is false (`registry-work-order-activation.ts:585-605`). Both probes show
   the order still becoming `active` after the scheduler/resume without PPE:
   `probe-stop-rules` advisory case → `active`; `probe-job-wiring` → `OK`/`active`. The
   activation tool enforces the gate, but `runScheduler` does not re-check it on auto-bind.
   An agent can skip the PPE purchase and still get a spray bound and run.

3. **Paused stop-rule order carries no "resume when" hint.** The `STOP_RULE_BREACHED`
   effect says "reschedule or raise the ticket cutoff then resume_work_order"
   (`scheduler/index.ts:1094-1096`), but the observation/`get_work_orders` read does not
   publish the current weather value vs the cutoff or the days the window is expected to
   reopen. `get_spray_stop_status` is the natural place and is broken (stage 1).

4. **`applicationConditionsFromGeometry` is dead** (zero callers in `src/`) and
   `applySprayTicketDriftTerm` is dead (zero production callers) — see stage 4.

## Fix

- Make the scheduler stop-rule gate unconditional on `order.effectData?.kind === 'spray_field'
  && effectData.stopRule !== undefined` (remove the `strictTicketPolicy` requirement in
  `strictStopRuleBreach`), and re-run the existing `strict-policy-gates` test plus a new
  non-strict case.
- Hoist `sprayPPEStocked` into the scheduler's activation gate (or into the shared
  `bindAndActivate` used by both `activate_work_order` and `runScheduler`), and add a
  regression test that a queued PPE-blocked spray is not auto-activated.
- Publish `currentWeather` and `cutoff` (or a `stopsWhen` summary) on the paused work-order
  read and on `get_spray_stop_status` so an agent can see when to resume.
- Delete or wire the two dead exports.

## Evidence

- `probes/probe-job-wiring.seed1.ts` / `.out` (`runtime-probed`).
- `source-verified`: `crop-completion.ts:1771-1772`, `crop-operations.ts:866-1335`,
  `scheduler/index.ts:625-655,1086-1100,1440-1460`, `registry/scheduler.ts:1317-1410`,
  `registry-work-order-activation.ts:585-610`, `field-work.ts:345-420`.

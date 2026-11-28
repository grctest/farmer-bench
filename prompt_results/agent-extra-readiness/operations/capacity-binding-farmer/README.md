# Capacity binding — audit

Lens: every field order binds real slots or queues without spending seed early.

**Verdict: PASS with caveats — planting creation is seed-neutral until a slot binds, and the machine-slot floor defect is fixed; a published crew helper is still dead and one capacity-pressure path still returns `OK` instead of `QUEUED`.** Re-verified against current `src/` this run; two prior claims resolved.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | PASS (source-verified) |
| 2. Resource derivation | [02-resource-derivation.md](02-resource-derivation.md) | PASS (source-verified + runtime-probed; prior defect fixed) |
| 3. Phase capacity | [03-phase-capacity.md](03-phase-capacity.md) | PASS (source-verified) |
| 4. Order creation | [04-order-creation.md](04-order-creation.md) | PASS (source-verified) |
| 5. Activation gate | [05-activation-gate.md](05-activation-gate.md) | PARTIAL (source-verified) |
| 6. Queue path | [06-queue-path.md](06-queue-path.md) | PASS (source-verified; stale premise resolved) |
| 7. Bound path | [07-bound-path.md](07-bound-path.md) | PASS (source-verified) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | PARTIAL (runtime-probed) |

[findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact symbol fixes. The legacy `probes/` scripts/JSON in this folder are historical artifacts from an earlier run; the current authoritative evidence is the source-verified and runtime-probed results in the stage documents above (notably the grounded-fleet result that supersedes the old CB-01 claim).

## Now-fixed / stale claims resolved this run

- **CB-01 fixed:** the phantom machine slot is gone. `src/farmbench/engine/scheduler/capacity.ts:231-236` now derives machines from the serviceable fleet when any machine exists and uses `base.machines` only as a no-state fallback. A grounded seed-1 fleet produced `{crew:1, machines:0, trucks:0}` by direct runtime probe.
- **CB-03 partially fixed:** `src/farmbench/tools/registry-work-orders.ts:2176` now returns `code:'QUEUED'` on capacity failure in `maybeActivateCropWorkOrder`; the `OK`+`queuedReason` residue remains in `registry-work-order-activation.ts:1034`.
- **CB-04 resolved:** queued orders do not spend seed early; the bound-status gate is live.

## Design docs read

`README.md`; `lat.md/scheduler.md#Capacity` / `#Work orders` / `#Scheduling loop` / `#Crew capacity caveat` / `#Carry-over and resume`; `lat.md/tool-domains.md#Work-order tools` / `#Schema fallbacks`; `lat.md/tools.md#Dispatcher sessions` / `#Observations`; `lat.md/runner-internals.md#Guards, limits, and validation`; `lat.md/finance.md#Night settlement`; `lat.md/simulation.md#Phase clock` / `#Tick ordering` / `#Sleep and multi-day advance`; `lat.md/core-primitives.md#Calendar`; `lat.md/architecture.md#Rulesets and comparability`; `lat.md/spatial-internals.md#Cell addressing and hashing`; plus remaining non-test `lat.md/*.md` docs.

## Evidence convention

- **source-verified** — direct reads of cited symbols and live-caller chains in the current checkout.
- **runtime-probed** — bun v1.4.5, `seed=1`, direct `capacityResourcesForState` probe; no live model provider invoked.
- **committed-artifact** — probe output in stage 8.

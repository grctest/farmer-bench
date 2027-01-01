# Single posting

## Scope

Parts, labour and the condition change must post once per job.

## Sources read

- `lat.md/finance.md#Ledger` — balanced double-entry postings; no subsystem can mint or lose cents.
- `lat.md/machinery-labor.md#Shop, parts and preventive maintenance` — completion calls the same `repairMachine` routine as direct repair; a repair posts the parts/labour leg as one repair debit.
- `src/farmbench/engine/shop.ts#pay`, `#openRepairJob`, `#completeRepairJob`
- `src/farmbench/engine/machinery.ts#repairMachine`, `#withRecomputedResale`

## Static reading (source-verified)

- On success, `openRepairJob` calls `pay(state, clock, quoteCents, "Repair job: <machineId>")` (`shop.ts:420`), which posts one balanced entry: `repairs` debit / `cash` credit.
- `completeRepairJob` (`shop.ts:434`) posts no ledger entries; it applies `repairMachine(machine, conditionGain, 0)` and clears `outOfService` / `readyTick`. The condition write is a single `withRecomputedResale`.
- A completed job is marked `complete: true`; a second completion returns `ALREADY_CONTAINED` before any write.

## Runtime probe (seed 1, runtime-probed)

Probe: `probes/probe-parts-on-paper.seed1.ts` (`stage1`).

| Point | Postings with memo `Repair job: row_crop_tractor_150` | Repairs debit | Cash credit |
|---|---|---|---|
| After open, before completion | 1 | 1,381,818c | 1,381,818c |
| After completion | 1 | 1,381,818c | 1,381,818c |
| After a duplicate complete attempt | 1 (`ALREADY_CONTAINED`) | 1,381,818c | 1,381,818c |

The condition change is applied exactly once on completion: condition 55 → 75; `resaleValueCents` 427,500 → 582,955; `fullConditionValueCents` unchanged. The engine returns `costCents: 0` from `completeRepairJob`; the tool surface returns only the job id:

```json
{"ok": true, "code": "OK", "data": {"id": "JOB-0-3-0"}}
```

## Findings from this path

- The repair accounting and condition write are single-posting per job.
- Caveat: the second-open guard returns an unregistered code (`JOB_ALREADY_OPEN`), surfacing as `HARNESS_ERROR` rather than a clean rejection. See [findings-and-fixes.md](findings-and-fixes.md) F3.

## Status

- Evidence class: `doc-verified`, `source-verified`, `runtime-probed`
- Outcome: pass for single posting; F3 result-code defect

## Post-fix status (2026-12-31)

- F3 fixed: `JOB_ALREADY_OPEN` is now a registered result code and the duplicate open is a clean rejection, not `HARNESS_ERROR`.
- Final outcome: **pass**.

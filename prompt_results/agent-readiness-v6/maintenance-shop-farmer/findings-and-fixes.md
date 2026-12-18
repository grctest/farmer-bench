# Findings and fixes — maintenance-shop farmer

Severity rubric (from the prompt): **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings below are **source-verified [S]** unless marked otherwise. No runtime probe was run. Historical IDs are preserved (MSH-13/14/16); new IDs continue the sequence.

---

## MSH-16 — Critical — Direct repair mints NAV from a condition-scaled basis without the hours/age haircut

**Finding.** `machineRepairQuote` (`src/farmbench/engine/machinery.ts#machineRepairQuote:1129-1172`) charges `dealerRepairQuoteCents(machine, gain, express)`, which prices `repairQuoteCents(resaleValueAtCondition(machine, machine.condition), ...)` — i.e. `fullConditionValue × (condition/100) × gain%` — with **no** hours/age haircut. The NAV restored by the same repair is `repairValueGainCents` = `realisticResaleValueCents(restored) − realisticResaleValueCents(current)`, which applies `wear=min(0.6,hours/5000)`, `aging=min(0.4,age×0.05)` and the 25% used-equipment haircut (`transaction-friction.ts#appraisalResaleCents`). When the haircut factor exceeds `condition/100` (low-hour implements, or very low-condition machines), the restored NAV exceeds the cash charge; the handler even reports the positive `netNavCents` but does not block it (`registry/machinery-repair.ts:477-483`). Source-derived seed-1 example: `planter_8row` (condition 65, `engineHours:null`, F=1,538,462c, h=0.75), gain 20 → charge 200,000c, NAV gain 230,769c, **net +30,769c** per repair; yard repair roughly doubles it. This is a money mint and a repeated-cycle exploit. [S]

**Exact fix.** In `src/farmbench/engine/machinery.ts#machineRepairQuote`, compute `const navGain = repairValueGainCents(machine, conditionGainApplied);` and set `const quotedCents = Math.max(dealerRepairQuoteCents(machine, conditionGainApplied, express), navGain);` (or route `dealerRepairQuoteCents` itself through `Math.max(..., repairValueGainCents(...))`). For `vendor === 'yard'`, additionally enforce `labourCents + partsCents >= navGain` by raising `labourCents` to `Math.max(labourCents, navGain - partsCents)`. Optionally mirror the same floor in `src/farmbench/engine/shop.ts#openRepairJob` (already NAV-safe at `full*gain`, but a shared floor makes the invariant single-sourced). Do not change `repairValueGainCents`/`realisticResaleValueCents` — they are the NAV authority. [S]

**Positive regression scenario.** With a seeded condition-60 implement (`engineHours:null`, full basis F), call `repair_machine` dealer gain 20 and assert `chargedQuoteCents >= valueGainCents` and `netNavCents <= 0`; repeat for yard and express variants. [S]

**Negative regression scenario.** A high-hour, high-condition machine where `dealerRepairQuoteCents > navGain` must still charge the dealer quote unchanged (no undercharging); a ground/zero-gain restart must still post the minimal visit and never mint. [S]

---

## MSH-13 — High — `manage_shop` provider schema drops `quantity`, `machineId`/`machine_id` and `hours`

**Finding.** `shopToolEntries` reads `quantity` (order), `machineId`/`machine_id` (open) and `hours` (upgrade) (`src/farmbench/tools/registry/shop.ts:59-111`). But `TOOL_ARG_KEYS_BY_NAME['manage_shop']` lacks `hours`, and `mutationToolArgKeys` (`src/farmbench/tools/registry.ts:392-413`) keeps a key only when one of its `argWords` appears in `argWords(description + name + action)`. The description contains no "quantity", "machine" or "hours", so `part_id`/`job_id`/`action`/`verb` survive while `quantity`, `machine_id` and `hours` are dropped; `canonicalizeProviderSchema` then collapses camelCase aliases. Result: from the provider surface an agent cannot open a shop repair job (no machine id), cannot order more than one part, and cannot upgrade bay hours. Dispatch validation still uses the domain-wide schema, so the engine would honour the args if they could be sent. Committed artifact `docs/reference/tools/machinery-5.json` confirms the narrowed property set [A]. This is an advertised-capability-dead core-loop blocker for the persona. [S]

**Exact fix.** Give `manage_shop` a hand-written `inputSchema` in `src/farmbench/tools/registry/shop.ts` with `additionalProperties:false` and properties `action`/`verb`, `partId`/`part_id`, `quantity` (integer ≥1), `machineId`/`machine_id`, `jobId`/`job_id`, `hours` (integer >0), plus alias expansion for `validationInputSchema`; add action-conditional required groups to `CONDITIONAL_REQUIRED_TOOL_ARGS` in `src/farmbench/tools/registry.ts` (`order`→part id, `open`→machine id + part id, `complete`→job id, `upgrade`→hours) and add `hours` to `TOOL_ARG_KEYS_BY_NAME['manage_shop']` in `src/farmbench/tools/input-schema-fallbacks.json` (regenerate the fallback manifest). Keep `isReadTool` classification unchanged. [S]

**Positive regression scenario.** `exportToolSchemas()` for `manage_shop` contains all handler keys and conditional `order/open/complete/upgrade` groups; a provider-shaped call `{action:'open', machineId:'utility_tractor_75', partId:'bearing'}` binds a machine and opens a job; `{action:'order', partId:'bearing', quantity:3}` charges 3× catalog cost. [S]

**Negative regression scenario.** `{action:'complete'}` without `jobId` and `{action:'upgrade'}` without `hours` fail schema validation with specific issues; an unknown key (e.g. `priceCents`) is rejected, not silently settled; `dry_run:true` still previews without mutation. [S]

---

## MSH-17 — High — Parts reorder reuses a stale arrival stamp, bypassing lead time

**Finding.** In `src/farmbench/engine/shop.ts#orderParts:209-217`, merging a reorder into an existing parts line keeps `line.arrivesDay ?? arrival.day`. Because the line always has a non-null arrival, the fresh `arrival` is discarded; once the original batch has landed (`arrivesDay <= now`), `onHandParts` treats the newly ordered quantity as on hand immediately. A day-10 order of 1 bearing (arrives 15) reordered on day 16 with 4 more shows all 5 on hand on day 16 instead of 1 on hand / 4 arriving day 21. This is an economically exploitable duplicate-order settlement defect that negates the persona's lead-time edge. [S]

**Exact fix.** Replace the single scalar arrival on `PartsLine` with per-batch stamps (e.g. `readonly batches: readonly {quantity:number; arrivesDay:number; arrivesYearIndex:number}[]`), have `orderParts` append a new batch with the fresh `arrival` on every order, and make `onHandParts` sum only batches whose `arrivesYearIndex*365+arrivesDay <= yearIndex*365+day`. `openRepairJob` must consume exactly one on-hand unit from the earliest arrived batch. Update `assertShopState` in `src/farmbench/engine/state/invariants-extra.ts#assertShopState` to validate batch quantities/arrivals (and keep one line per `partId`, preserving the uniqueness invariant). If a schema change is too wide, minimally split a reorder into a second line with a composite id (`<partId>@<arrivalOrdinal>`) and key uniqueness on that id instead of `partId`. [S]

**Positive regression scenario.** Order 1 unit day 10 (lead 5), reorder 4 units day 16; assert `onHandParts=1` on day 16, `=5` on day 21, and each batch charged exactly once. [S]

**Negative regression scenario.** Reorder before the first arrival keeps the first batch's arrival and gives the second batch its own later arrival; no line quantity goes negative after `openRepairJob` consumes a part; the 12-line cap and unique-id invariant still hold. [S]

---

## MSH-18 — High — Pivot-fire structure damage bypasses the canonical condition/resale writer

**Finding.** `src/farmbench/engine/machinery-system.ts#settlePivotFireExposure:1926-1939` lowers `structure.condition` by `PIVOT_FIRE_CONDITION_POINTS` (6) on `machine_shed`/`fuel_tank` but leaves `resaleValueCents` and `fullResaleValueCents` unchanged. All other structure damage routes through `src/farmbench/engine/machinery.ts#applyStructureConditionWrite`, which writes condition, resale and the stable full basis together. Opening structures are stamped (`scenario.ts:785-787`), so NAV's `structureWriteDownCents = resale − full` (`scoring.ts:440-458`) stays at the pre-fire loss while `structureResaleValueAtCondition` quotes the lower conditioned value. For `machine_shed` (F≈2,857,143c) NAV overstates the loss by ≈171,429c after one fire. A one-keyed liability is posted, but the asset write-down is missed. [S]

**Exact fix.** In `settlePivotFireExposure`, replace the direct `structures.map` write with `applyStructureConditionWrite(structure, structure.condition - PIVOT_FIRE_CONDITION_POINTS)` for each matched structure, importing the helper from `engine/machinery.ts`. Keep the once-keyed liability posting and `exposedSubjects` count unchanged. [S]

**Positive regression scenario.** Seed a burned `irrigation_pivot` with a recent field order and an intact `machine_shed`; after the Night pass assert shed condition and resale both fall by the 6-point write-down and `structureWriteDownCents` grows by `full×0.06`. [S]

**Negative regression scenario.** No burned pivot → no structure write and no liability; a repeated fire event id does not double-post cash or double-write condition; an already-failed shed does not go negative. [S]

---

## MSH-19 — Medium — Shop-job machines auto-return to service before the condition gain is applied

**Finding.** `src/farmbench/engine/machinery-system.ts#completeReadyRepairs:1049-1084` clears `outOfService` and `readyTick` for every machine with `readyTick <= clock.ticks`, without checking `workshopJobId` or `shop.jobs[].complete`. A machine parked by `openRepairJob` therefore becomes bindable at `readyTick` while its job is still open and its condition is still the pre-repair value; the gain only lands when the agent calls `manage_shop action=complete`. Direct `repair_machine` applies its condition gain at call time, so the same auto-release is correct there. The downtime/condition gate is thus asymmetric between the two repair routes. [S]

**Exact fix.** In `completeReadyRepairs`, skip machines whose `workshopJobId` starts with `JOB-`/`HIRE-` and whose matching shop job is not `complete` (read `state.extendedSystems.shop.jobs`), or better, route shop-job release through `completeRepairJob` so the condition gain and `outOfService=false` are one atomic write. Leave direct-repair machines (`WS-R-...`) on the existing ready-tick return path. [S]

**Positive regression scenario.** Open a shop job, advance past `readyTick` without completing: assert the machine remains `outOfService` and `shop.jobs[].complete === false`; then call `manage_shop action=complete` and assert condition rises and `outOfService` clears. [S]

**Negative regression scenario.** A direct `repair_machine` machine still returns to service automatically at `readyTick` and resumes only its persisted `repairResumeWorkOrderIds`; no paused operator order auto-resumes. [S]

---

## MSH-20 — Low — Replacement-cover booking helpers have no live caller

**Finding.** `src/farmbench/engine/shop.ts#bookCustomHireReplacement:744-822` and `#customHireWindowQuoteView:674-690` are exported but have no caller anywhere in `src/`; only `quoteRepairReplacementCover` is live (in `openRepairJob` data and `shopAlerts`). `lat.md/machinery-labor.md#Machinery wear` nevertheless describes downtime cover as a priced, once-keyed replacement window. A helper without a live caller is not an implemented loop. [S]

**Exact fix.** Either wire a `manage_shop action=cover` handler in `src/farmbench/tools/registry/shop.ts` that calls `bookCustomHireReplacement` with a once-keyed ledger posting (and expose `customHireWindowQuoteView` as its dry-run preview), or delete the booking path from the advertised contract in `lat.md/machinery-labor.md` and mark the helpers advisory-only. [S]

**Positive regression scenario.** After a repair quote shows `available:true`, `manage_shop action=cover` debits `contractor_expense`, credits `cash` once, and stamps the machine with the hire job id. [S]

**Negative regression scenario.** A second cover booking for the same window returns `ALREADY_SETTLED`/`CONTRACTOR_UNAVAILABLE` and moves no cash; quoting still mints no lots or inventory. [S]

---

## MSH-21 — Low — `get_observation` shop alerts omit `enablingTool`

**Finding.** `src/farmbench/engine/shop.ts#shopAlerts:468-558` returns overdue/ready/service-due/replacement alerts with `id`, `kind`, `message`, `severity` and optional `replacementCover`, but no `enablingTool`. `observe-views.ts:5091-5101` infers one from `enablingTool ?? salesAlertEnablingTool ?? requires ?? /call (\w+)/`; the shop messages match none, so an agent reading only `get_observation` is not told to call `manage_shop action=complete` for a ready job. `manage_shop action=due` does stamp `enablingTool:'manage_shop'`, so the information exists on a different tool surface. [S]

**Exact fix.** In `shopAlerts`, add `enablingTool:'manage_shop action:complete'` to ready-job alerts, `'manage_shop action:due'` to overdue-service alerts, and keep `'schedule_maintenance'` on the service-due-after-repair alert (already in its message). Use the colon form parsed by `src/farmbench/engine/enabling-tool-integrity.ts#parseToolReference` so `validateRegisteredToolReference` accepts them. [S]

**Positive regression scenario.** A ready shop job yields an observation alert whose `enablingTool` resolves to the registered `manage_shop` tool with `action:complete`. [S]

**Negative regression scenario.** No alert points at an unregistered tool id; `noticeEnablingTool`/`resolveEnablingTool` coverage report remains empty of unresolved names. [S]

---

## Resolved since prior audit (historical leads re-derived from current source)

These items were listed in the prompt's post-remediation notes as resolved/open. Each was re-verified against current source; they are **not** re-reported as findings.

| Prior item | Current source status | Class |
| --- | --- | --- |
| Service Night wiring fixed (`createMachinerySystem` calls the service path) | Confirmed: `src/farmbench/engine/machinery-system.ts:672-674` calls `runScheduledMaintenance(next)` on `phase==='night'`. | [S] |
| `withRecomputedResale` has live callers | Confirmed: wear, repair, fire, cold exposure, configure/calibration, harvest loss, events, opening scenario, lifecycle drivers. | [S] |
| Breakdown helpers live (`applyMachineWear`, `breakdownHazard`, `rollBreakdown`) | Confirmed active-order callers in `machinery-system.ts:320-528`; `COLD_WEAR_MULTIPLIER=4` and neglect uplift live (`:429-440`). | [S] |
| Shop registrations re-verified after registry split | Confirmed exactly one `manage_shop` entry (`tools/registry/shop.ts#shopToolEntries`); duplicate names throw at `TOOL_BY_NAME` construction. | [S] |
| Machine fire damage routes through `applyMachineFireDamage` → `withRecomputedResale` | Confirmed callers `events.ts:1046` and `machinery-system.ts:311`; writer `machinery.ts:2507-2527`. | [S] |
| Routine service priced at `max(dealer quote, NAV gain)` | Confirmed `machinery.ts#machineMaintenanceCostCents:253-261`, used by both `schedule_maintenance` preview (`registry/machinery.ts:1670`) and Night service (`machinery-system.ts:2723`). | [S] |
| MSH-14 — completed shop jobs never pruned, 12-job invariant eventually rejects new jobs | **Resolved**: `boundedShopJobs` drops oldest completed rows when total > 12 (`shop.ts:107-119`, called on every open/booking), and the open-job cap counts only `!job.complete` (`:321`). `assertShopState`'s `jobs.length<=12` invariant stays satisfied. | [S] |
| MSH-13 — scheduled service restores full condition, clears `outOfService`, leaves stale `readyTick` | **Resolved** for this sub-issue: `runScheduledMaintenance` preserves `pendingRepairTick`/`readyTick` and keeps `outOfService` when a repair is still pending (`machinery-system.ts:2749-2762`). The *schema* portion of MSH-13 remains open (see above). | [S] |
| Pivot-fire structure damage bypasses `applyStructureConditionWrite` | **Still open** — re-reported as MSH-18. | [S] |

---

## Summary table

| ID | Severity | Status | Primary file/symbol |
| --- | --- | --- | --- |
| MSH-16 | Critical | Open | `src/farmbench/engine/machinery.ts#machineRepairQuote`, `#dealerRepairQuoteCents` |
| MSH-13 | High | Open (schema part) | `src/farmbench/tools/registry/shop.ts#shopToolEntries`, `registry.ts#mutationToolArgKeys`, `input-schema-fallbacks.json` |
| MSH-17 | High | Open | `src/farmbench/engine/shop.ts#orderParts`, `#onHandParts` |
| MSH-18 | High | Open | `src/farmbench/engine/machinery-system.ts#settlePivotFireExposure` |
| MSH-19 | Medium | Open | `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` |
| MSH-20 | Low | Open | `src/farmbench/engine/shop.ts#bookCustomHireReplacement`, `#customHireWindowQuoteView` |
| MSH-21 | Low | Open | `src/farmbench/engine/shop.ts#shopAlerts` |

Counts: Critical 1, High 3, Medium 1, Low 2.

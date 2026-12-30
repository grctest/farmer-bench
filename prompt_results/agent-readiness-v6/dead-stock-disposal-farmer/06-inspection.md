# 06 — Inspection

Trace waste-duty sampling, inspection outcomes, notices/fines, and live
callers; do not assume a published inspection helper runs.

Evidence class: **source-verified**. Runtime not re-probed.

## Lawful authority (published helpers)

| Symbol | Location | Behaviour |
|---|---|---|
| `WASTE_DUTY_KINDS` | `src/farmbench/engine/waste-system.ts` | 11 duties incl. `dead_stock` |
| `WASTE_DUTY_REGULATIONS` | `waste-system.ts` | per-duty regulation/requirement strings |
| `wasteDutyCostCents` / `chargeWasteDuty` | `waste-system.ts` | published duty cost; balanced `utilities`/`cash` posting with optional once-key |
| `sampleWasteDutiesForInspection` | `waste-system.ts` | deterministic `events`-stream draw ordering, first `sampleSize` (3) |
| `wasteInspectionOutcome` | `waste-system.ts` | returns `sampled`, `missed`, `missedInSample`, `standingHit`, `liabilityCents` (via `pollutionLiabilityCents`), `regulations` |
| `pollutionLiabilityCents` | `waste-system.ts` | `spillPenaltyCents(spillSize, 500)` less rider cap |
| `pollutionRiderPremiumCents` | `waste-system.ts` | 10% of rider cap |
| `noticeFineCents` | `waste-system.ts` | `daysLate * dailyFine` after `NOTICE_TO_COMPLY_DAYS` |
| `SPILL_RESPONSE_HOURS` | `waste-system.ts` | 24 h |
| `advanceWasteNightTick` | `waste-system.ts` | missed collection notice, spill liability accrual (capped 50 000/tick), notice-to-comply fine, waste inspection, unsafe forage |
| `advanceWasteInspectionNight` (private) | `src/farmbench/engine/automation.ts` | a second Night inspection over duties/spills |

## Live callers — there are two, and they disagree (DS-04 confirmed open)

| Caller | Chain | What it inspects | What it charges | Notice id |
|---|---|---|---|---|
| `advanceWasteNightTick` | `finance/lending-night.ts` (`settlementSweepsNight`) ← `createFinanceSystem` | `spill_cleanup` if any uncontained spill; `dead_stock` if any herd looks overdue (count-based: `disposes < deaths.length`, fixed `deadStockDeadlineHours(0.5)`) | `chargeWasteDuty` for the **sampled subset** of missed duties (e.g. 22 000 for `dead_stock`, 45 000 for `spill_cleanup`), one per night, once-keyed | `NOTICE-WASTE-INSPECTION-<year>-<day>` (`enablingTool: get_waste_status`) |
| `advanceWasteInspectionNight` | `scheduler/index.ts` → `runNightAutomations` (unconditional on night, no automation rules needed) | only `container_return` (collection overdue) and `spill_cleanup`; **never `dead_stock`** | `payOrAccrue(liabilityCents = pollutionLiabilityCents(spillSize))` — the full spill penalty, uncapped and not offset by the accrual already posted by the other path | `NOTICE-WASTE-INSPECTION-<year>-<day>` (duplicate gets `-2` via `uniqueNoticeId`); no `enablingTool` |

Both run on the **same Night** and both require `state.extendedSystems.waste`
to exist. Since the Night tick (`advanceWasteNightTick`) does not create the
seam, it is only created by `collect_waste`, `record_spill`, or an internal
spill (`water-operations.ts`, `crop-haul.ts`). The opening farm has no `waste`
seam (`scenario.ts#buildStartingState` sets only `extendedSystems.wellbeing`),
so on an untouched farm **no waste inspection runs at all** — including the
dead-stock sample. That is a hidden, opt-in-by-accident compliance loop.

## Outcomes, notices and fines

- `chargeWasteDuty` → `utilities` debit, `cash` credit, once-keyed.
- `payOrAccrue` → `fines` debit, `cash`/`accounts_payable` credit.
- `NOTICE-WASTE-INSPECTION` notices are published into `state.notices`; the
  `standingHit` value is written into the message but is **never applied** to
  `neighbours[]` by either path.
- `noticeEnablingTool` maps `WASTE_INSPECTION` → `get_waste_status`,
  `COLLECTION_MISSED` → `collect_waste`, `SPILL_PENALTY` → `contain_spill`,
  `NOTICE_FINE` → `get_waste_status`.

## What the agent can read

- No read-only inspection preview exists: `wasteInspectionOutcome` and
  `sampleWasteDutiesForInspection` have **no** tool caller
  (`rg` confirms only the two Night callers). The agent cannot see which duties
  would be sampled, whether the sample would hit, or what the founded liability
  would be before the Night closes.
- `get_waste_status` returns collection due / last pickup / night-sweep due; it
  does not return the duty catalogue, inspection history, or any dead-stock
  deadline.
- `get_spill_status` returns spills with `reportStatus` (reportable/threshold).

## Findings at this stage

- **F3 / DS-04 (High):** two independent Night inspection authorities with
  different duty sets, different charging models and different notice shapes;
  dead stock is invisible to the automation authority; spills can be charged
  twice in one night (capped accrual + full `pollutionLiabilityCents`); two
  `WASTE_INSPECTION` notices per day. Must be collapsed to one authoritative
  inspection.
- **F12 (Medium):** the `waste` seam is never seeded, so the inspection path
  is silently skipped on an untouched farm; `advanceWasteNightTick` uses a
  count-only dead-stock test (`disposes >= deaths.length`) rather than the
  ordinal pairing, so an earlier disposal masks a new death; and the severity
  used for the deadline is hard-coded to 0.5.
- **F13 (Low):** `standingHit` is computed but never applied by either
  authority; the automation notice carries no `enablingTool`; `wasteInspectionOutcome`
  is dead from the tool surface (no preview).
- **F14 (Low):** `advanceWasteInspectionNight` is invoked from
  `runNightAutomations` unconditionally (outside any automation rule), so it is
  not gated by the automation seam despite living there.

## Gate assessment

- Exposed: **partial** — the outcomes are published helpers but not exposed
  through any tool.
- Executed: see F3 — two callers execute, with conflicting effects.
- Effective: **partial** — charges are real but duplicated and inconsistently
  triggered.
- Observable/recoverable: **partial** — the agent only learns of a hit through
  the notice after the Night; no pre-night expectation is available.

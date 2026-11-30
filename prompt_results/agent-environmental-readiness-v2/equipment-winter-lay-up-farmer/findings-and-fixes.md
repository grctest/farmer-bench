# Findings and fixes — equipment winter-lay-up farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read, `[runtime-probed]` by read-only probe, and `[committed-artifact]` for declared lenses. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** Lay-up tool registration, the 8,500-cent balanced posting and cover protection remain live; none of the five findings was resolved. All five remain (1 high, 3 medium, 1 low): `applyMachineLayUp` is still private and the six-night cold-loss cap remains.

## Open findings (5)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F-01 | HIGH | Profit lens is a 1-day condition proxy that never lays up a machine | `[source-verified]` + `[committed-artifact]` | `runner/lifecycle-drivers-environmental.ts:950-956`; `scenario-library.ts:795` |
| F-02 | MEDIUM | Cited `applyMachineLayUp` is private; the public tool duplicates it | `[source-verified]` | `engine/machinery-system.ts#applyMachineLayUp:1682`; `tools/registry/machinery-logistics.ts:1136-1293` |
| F-03 | MEDIUM | Tool accepts but ignores `daysUntilFreeze` and `fuelLitres` | `[source-verified]` | `tools/registry/machinery-logistics.ts` `layUpToolEntry`/handler |
| F-04 | MEDIUM | Cold-exposure loss saturates after six nights | `[source-verified]` | `engine/machinery-system.ts` nightly exposure |
| F-05 | LOW | Lay-up can be applied to a busy machine | `[source-verified]` | `tools/registry/machinery-logistics.ts:1136-1214` |

### F-01 — HIGH — 1-day proxy, never lays up

`machineLens` backs id `equipment-winter-lay-up-farmer` with condition/resale patches and no lay-up step; the spec has no `horizonDays`. The committed row is a 1-day proxy.
**Fix:** add a 365-day `winter_lay_up` driver that stores careful vs exposed fleets through the public tool and compares condition, resale, the 8,500-cent cost and NAV.
**Regression scenarios:** positive — a laid-up fleet has better condition/resale at year end; negative — only a static condition patch differs.

### F-02 — MEDIUM — Private helper, duplicated tool

`applyMachineLayUp` is module-private (`machinery-system.ts:1682`) and used only by the Night pass; the public `lay_up_machine` handler independently stamps the same seams and posts the same 8,500-cent ledger entries. Two authorities can drift.
**Fix:** export a shared `layUpMachine(state, machineId, clock, catalog)` and call it from both the tool and the Night pass.
**Regression scenarios:** positive — tool and Night pass produce identical stamps; negative — the two paths diverge on cost or seams.

### F-03 — MEDIUM — Ignored tool arguments

`layUpToolEntry.inputSchema` declares `daysUntilFreeze` and `fuelLitres`, but the handler reads only `machineId`/`structureId`/`dry_run`; `fuelLitres` is never read even though `lat.md/machinery-labor.md` treats fogging/fuelling as the point of lay-up.
**Fix:** implement both arguments or remove them from the schema and fallback keys so the contract is honest.
**Regression scenarios:** positive — requesting a fill drains/fills to the requested litres; negative — the argument is silently discarded.

### F-04 — MEDIUM — Six-night cold-loss cap

The nightly exposure path sets `loss = 0` when `exposureCount >= 6`; further freezing nights are free, and only fuel-regime/`winterExposureEligible` machines are exposed.
**Fix:** use a small diminishing positive loss beyond night six, publish `coldExposureCount`/`remainingExposureNights`, and extend eligibility to idle implements without a tank.
**Regression scenarios:** positive — a seventh freezing night still costs condition; negative — degradation stops at six nights.

### F-05 — LOW — Lay-up of a busy machine

The tool checks `ALREADY_LAID_UP`, covered shed, catalogue and funds but no active/reserved work-order guard; the Night helper does check busy orders.
**Fix:** mirror the busy-order check in the tool and return `MACHINE_BUSY` with the order id.
**Regression scenarios:** positive — laying up a machine with a work order returns `MACHINE_BUSY`; negative — work is silently stranded.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| None of the five findings resolved | CONFIRMED `[source-verified]` | tool registration, balanced posting and protection remain live; all five findings still reproduce |

## Evidence chain (no fix needed)

`lay_up_machine` registered with hand-written and fallback schemas; real 8,500-cent posting, through-year stamp, drained-sprayer seam and `MACHINE_LAID_UP` notice; protection via `layUpProtectionActive`/`layUpCoverActive`; covered-shed capacity and enabling alert. No live provider or full suite was run.

# Equipment winter-lay-up farmer — findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days, runtime not re-probed.

## F1 — [High] Automatic Night lay-up spends 8,500c per idle machine with no cash guard or opt-out

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/machinery-system.ts:2404-2474` (`applyMachineLayUp`).
- **Why:** `const automatic = true` makes the pass run on every freezing Night. For every idle, serviceable,
  un-stored machine it calls `applyEffects` with an 8,500c repairs/cash post. Unlike the tool path
  (`machinery-logistics.ts:1485-1491`) it never checks `state.finance.cashCents`, and no invariant forbids
  negative cash (`state/invariants.ts:210-214`). Because a laid-up machine is refused at dispatch
  (`scheduler/machine-capability.ts:173-184`) and unlay also costs 8,500c, using a machine in winter costs a
  17,000c round trip that the agent never chose.
- **Exact fix:** gate the automatic pass on affordability (`if (next.finance.cashCents <
  MACHINE_LAY_UP_COST_CENTS) continue;`) and on an explicit policy (run config or `layUpRequested`), emitting a
  notice when skipped.
- **Positive regression:** a farm with cash below 8,500c ends the Night with unchanged cash and a
  `LAY_UP_DEFERRED` notice instead of a negative balance.
- **Negative regression:** a machine explicitly requested for lay-up with sufficient cash is stored once and not
  charged twice.
- **Re-verified:** `src/farmbench/engine/machinery-system.ts:2404-2474` (source-verified): `const automatic = true`
  (`:2405`), the post is unconditional (`:2457-2474`), and `applyEffects` posts without a funds check
  (`src/farmbench/engine/effects.ts:126-141`) while the summary invariant only requires ledger cash to equal
  `finance.cashCents` and be a safe integer (`src/farmbench/engine/state/invariants.ts:210-215`). The 17,000c
  round trip is a floor, not the worst case: `unlay_machine` clears every lay-up stamp
  (`src/farmbench/tools/registry/machinery-logistics.ts:1699-1717`), so the next freezing Night lays the machine
  up again for another 8,500c. Severity stays High.

## F2 — [Medium] `automatic = true` makes the requested/not-requested branch dead code

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/machinery-system.ts:2404-2421`.
- **Why:** the `if (automatic)` arm always wins, so the `else if` block that emits `NOT_REQUESTED` and the
  `machine.layUpRequested` filter at `:2425` are unreachable in the automatic path. The tool immediately clears
  `layUpRequested`, so the flag has no live meaning.
- **Exact fix:** replace the literal with a resolved policy (`automatic = resolveLayUpPolicy(state)`) or delete
  the dead branch and the unused `layUpRequested` reads.
- **Positive regression:** with policy "manual", no machine is stored without a request and `NOT_REQUESTED` is emitted.
- **Negative regression:** with policy "auto", behaviour is unchanged.
- **Re-verified:** `src/farmbench/engine/machinery-system.ts:2405`, `:2408-2421`, `:2425` (source-verified): the literal always selects the first arm, and both the tool (`src/farmbench/tools/registry/machinery-logistics.ts:1537`) and the Night path (`machinery-system.ts:2482`) clear `layUpRequested`.

## F3 — [Medium] `applyMachineLayUp` is not exported

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/machinery-system.ts:2404`.
- **Why:** the automatic policy can only be exercised through a full Night tick, so it cannot be unit-tested or
  observed in isolation; the prompt's caveat "applyMachineLayUp is still private" is confirmed.
- **Exact fix:** export it (and the cold-exposure pass) from the machinery system module for direct testing.
- **Positive regression:** a unit test calls `applyMachineLayUp` on a small state and asserts one post per machine.
- **Negative regression:** no production caller changes.
- **Re-verified:** `src/farmbench/engine/machinery-system.ts:2404` (source-verified): `applyMachineLayUp` is a module-private function; `applyMachineColdExposure` (`:2534`) is private too.

## F4 — [Medium] Shed capacity is 15 implements; overflow is silently left exposed

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/machinery-system.ts:2389-2402`; `infrastructure-assets.ts:148`;
  `scenario.ts:129-135`.
- **Why:** `coveredShedForNightLayUp` returns the single `machine_shed` only while
  `occupied * 200 < 3000`. The 16th idle machine gets a single farm-wide `NO_COVERED_SHED` notice and still
  suffers cold-soak. The agent cannot see per-machine cover.
- **Exact fix:** allow multiple sheds, and publish per-machine `coverActive` in `get_machinery_status`; queue
  machines rather than silently exposing extras.
- **Positive regression:** with 20 machines and 2 sheds, all 20 are covered or explicitly queued.
- **Negative regression:** a failed shed no longer protects any machine (`layUpCoverActive`).
- **Re-verified:** `src/farmbench/engine/machinery-system.ts:2389-2402` (source-verified): only `machine_shed` is considered and the check is `occupied * SHED_SQ_FT_PER_IMPLEMENT < shed.capacity`; `SHED_SQ_FT_PER_IMPLEMENT = 200` (`src/farmbench/engine/infrastructure-assets.ts:148`) and the opening shed holds 3,000 sq ft (`src/farmbench/engine/scenario.ts:129-135`). The tool path (`src/farmbench/tools/registry/machinery-logistics.ts:1362-1388`) has the same single-shed restriction.

## F5 (Medium, corrected) — Cold-exposure damage is capped and decays, weakening neglect

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/machinery.ts:1525-1542`;
  `src/farmbench/engine/machinery-system.ts:2574-2593`.
- **Why:** the per-night loss is capped at 8 points and scaled by `max(0.1, 1/(1+count*0.25))`, so after the
  first few freezing nights an unstored machine loses little more than laid-up planning would suggest.
- **Exact fix:** if neglect should escalate, remove the 0.1 floor and let accumulated exposures raise breakdown
  probability; otherwise document the cap as intentional.
- **Positive regression:** 20 freezing nights leave a machine materially worse than 3.
- **Negative regression:** a covered machine still loses nothing.
- **Re-verified:** `src/farmbench/engine/machinery.ts:1525-1542` and `src/farmbench/engine/machinery-system.ts:2574-2582` (source-verified).
- **Correction:** the 8-point cap only binds a summer-fuel machine: the base loss is `min(8, severity * (4 + risk*16))`, so winter diesel (risk 0) tops out at 4 points per night (`machinery.ts:1537-1541`). The decay floor of 0.1 and the yearly reset of `coldExposureCount` (`machinery-system.ts:2574-2577`) are the real weakening; severity stays Medium.
- **Fix assessment:** Valid as written; prefer the "document the cap as intentional" branch unless neglect escalation is a product decision, because removing the floor also changes the laid-up-vs-exposed counterfactual (`src/farmbench/runner/lifecycle-drivers-environmental.ts:2005-2014`).

## F6 — [Low] No lay-up deadline or cover state in `get_machinery_status`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/machinery.ts:763-766`.
- **Why:** `daysUntilFreezingSeason` is only returned by the `lay_up_machine` dry-run, and cover-active is not
  projected at all.
- **Exact fix:** add `daysUntilFreeze` and `layUpCoverActive` to the machine status row.
- **Positive regression:** status shows the countdown before the freeze.
- **Negative regression:** none.
- **Re-verified:** `src/farmbench/tools/registry/machinery.ts:763-766`, `:738-740` (source-verified): status exposes `laidUp`, `layUpYearIndex`, `layUpDay`, `sprayerLayUp`, `freezing` and `freezingBasis`, but not `layUpThroughYearIndex`, cover-active, or `daysUntilFreeze` (`daysUntilFreezingSeason` appears only in the lay-up tool's preview/result, `src/farmbench/tools/registry/machinery-logistics.ts:1508`, `:1611`).

## F7 (Low, corrected) — Prompt "new symbols" are only partly unrelated to lay-up

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`;
  `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`.
- **Why:** the prompt notes list these as new symbols for this lens, but they concern automation-asset sale and
  work-window gating, not winter storage.
- **Exact fix:** correct the prompt/reference inventory to lay-up symbols
  (`applyMachineLayUp`, `layUpCoverActive`, `unlay_machine`).
- **Positive regression:** the cited inventory resolves to lay-up code.
- **Negative regression:** none.
- **Correction:** `src/farmbench/engine/machinery.ts:181` (`COLD_WEAR_MULTIPLIER = 4`) is directly cold-season relevant - it multiplies machinery wear in freezing weather at `src/farmbench/engine/machinery-system.ts:450` - so only `sellAutomationAsset` and `workWindowGateForOrder` are unrelated to this lens. Severity stays Low (prompt-inventory accuracy, not a mechanic defect).

## New findings (enhancement pass)

## NEW-01 - `lay_up_machine` ignores through-year cover and can charge twice

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/machinery-logistics.ts:1426-1435`; contrast `src/farmbench/engine/machinery-system.ts:2351-2361`
- Why: the tool's `ALREADY_LAID_UP` guard only compares `layUpYearIndex === clock.yearIndex`, while protection (and the Night pass's skip) also honours `layUpThroughYearIndex >= yearIndex`. A machine laid up in December is still protected in January of the next year, but the tool will accept a second lay-up and post another 8,500c even though cover is already active.
- Exact fix: Gate the tool (and its dry-run) on `layUpProtectionActive` rather than the single-year stamp, returning the existing `ALREADY_LAID_UP` code with the through-year index.
- Regression scenario (positive): calling `lay_up_machine` in January on a machine laid up in December returns `ALREADY_LAID_UP` with no ledger entry.
- Regression scenario (negative): after `unlay_machine` (which clears the stamps) the same machine can be laid up and charged once.

## Enhancement pass summary

| ID | Original severity | Disposition |
|---|---|---|
| F1 | High | Confirmed (round trip is a floor) |
| F2 | Medium | Confirmed |
| F3 | Medium | Confirmed |
| F4 | Medium | Confirmed |
| F5 | Medium | Corrected (cap binds only summer fuel) |
| F6 | Low | Confirmed |
| F7 | Low | Corrected (COLD_WEAR_MULTIPLIER is cold-relevant) |
| NEW-01 | Low | New - through-year cover not honoured by the lay-up tool |

Counts: confirmed 5, corrected 2, invalidated 0, new 1. Overall verdict unchanged: Partially functional.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F1 | High | OPEN | `applyMachineLayUp` still runs `automatic = true` and posts `MACHINE_LAY_UP_COST_CENTS` per idle machine with no cash guard (`src/farmbench/engine/machinery-system.ts:2404-2474`). |
| F2 | Medium | OPEN | The literal keeps the `NOT_REQUESTED` arm unreachable and `layUpRequested` is still cleared by tool and Night path (`src/farmbench/engine/machinery-system.ts:2405-2425`; `src/farmbench/tools/registry/machinery-logistics.ts:1645`). |
| F3 | Medium | OPEN | `applyMachineLayUp` and `applyMachineColdExposure` remain module-private (`src/farmbench/engine/machinery-system.ts:2404`, `:2534`). |
| F4 | Medium | BY-DESIGN `src/farmbench/tools/registry/structures.ts:479-485` | One `machine_shed` id is structural (duplicate build refused) and lay-up cover is that shed's sq_ft capacity (`src/farmbench/engine/machinery-system.ts:2389-2402`); overflow is announced with `NO_COVERED_SHED`. |
| F5 | Medium | DEFERRED product decision on neglect escalation | The 8-point cap and 0.1 decay floor are deliberate formula (`src/farmbench/engine/machinery.ts:1539-1556`; `src/farmbench/engine/machinery-system.ts:2574-2582`); whether neglect should compound is a design choice. |
| F6 | Low | OPEN | `get_machinery_status` still omits `layUpThroughYearIndex`, cover-active and `daysUntilFreeze` (`src/farmbench/tools/registry/machinery.ts:763-766`). |
| F7 | Low | DEFERRED prompt/reference inventory regeneration | The inventory text is prompt-owned, not in the source tree; `COLD_WEAR_MULTIPLIER` (`src/farmbench/engine/machinery.ts:195`) is cold-relevant while `sellAutomationAsset`/`workWindowGateForOrder` are not lay-up symbols. |
| NEW-01 | Low | OPEN | The tool still guards only `layUpYearIndex === yearIndex` (`src/farmbench/tools/registry/machinery-logistics.ts:1534-1543`) while cover honours `layUpThroughYearIndex` (`src/farmbench/engine/machinery-system.ts:2351-2361`). |
<!-- closure-pass:end -->

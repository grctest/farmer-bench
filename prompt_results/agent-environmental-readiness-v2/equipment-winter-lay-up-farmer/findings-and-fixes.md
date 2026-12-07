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

## F3 — [Medium] `applyMachineLayUp` is not exported

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/machinery-system.ts:2404`.
- **Why:** the automatic policy can only be exercised through a full Night tick, so it cannot be unit-tested or
  observed in isolation; the prompt's caveat "applyMachineLayUp is still private" is confirmed.
- **Exact fix:** export it (and the cold-exposure pass) from the machinery system module for direct testing.
- **Positive regression:** a unit test calls `applyMachineLayUp` on a small state and asserts one post per machine.
- **Negative regression:** no production caller changes.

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

## F5 — [Medium] Cold-exposure damage is capped and decays, weakening neglect

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/machinery.ts:1525-1542`;
  `src/farmbench/engine/machinery-system.ts:2574-2593`.
- **Why:** the per-night loss is capped at 8 points and scaled by `max(0.1, 1/(1+count*0.25))`, so after the
  first few freezing nights an unstored machine loses little more than laid-up planning would suggest.
- **Exact fix:** if neglect should escalate, remove the 0.1 floor and let accumulated exposures raise breakdown
  probability; otherwise document the cap as intentional.
- **Positive regression:** 20 freezing nights leave a machine materially worse than 3.
- **Negative regression:** a covered machine still loses nothing.

## F6 — [Low] No lay-up deadline or cover state in `get_machinery_status`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/machinery.ts:763-766`.
- **Why:** `daysUntilFreezingSeason` is only returned by the `lay_up_machine` dry-run, and cover-active is not
  projected at all.
- **Exact fix:** add `daysUntilFreeze` and `layUpCoverActive` to the machine status row.
- **Positive regression:** status shows the countdown before the freeze.
- **Negative regression:** none.

## F7 — [Low] Prompt "new symbols" are unrelated to lay-up

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`;
  `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`.
- **Why:** the prompt notes list these as new symbols for this lens, but they concern automation-asset sale and
  work-window gating, not winter storage.
- **Exact fix:** correct the prompt/reference inventory to lay-up symbols
  (`applyMachineLayUp`, `layUpCoverActive`, `unlay_machine`).
- **Positive regression:** the cited inventory resolves to lay-up code.
- **Negative regression:** none.

# Gate 10 - Repeatable and economical

A second season terminates without harness faults; guards fail safely and
support cost is separate from economic viability.

## Assessment

- **Termination:** the storage sweep, harvest completion and finance tail are
  normal tick systems with bounded loops (`advanceStoredCropQuality` maps a
  capped inventory, `MAX_END_DAY_TRANSITIONS` bounds day advance). No unbounded
  loop was found in the audited paths. **source-verified**.
- **Failing safely:** a completion that throws (outside cut window, before
  maturity, capacity) is recorded as a settlement fault with a deduplicated
  `CROP_SETTLEMENT_FAILED` notice rather than an illegal terminal transition
  (`finance-night.md#Night and work-order wiring`). Flower cooling refusal
  re-queues the order and keeps the stand intact.
- **Second season:** root-lot holding clocks use absolute ordinals, so a day-365
  rollover does not reset elapsed days; machine wear and repair debt persist.
- **Economical:** support cost is separated from the economic result - no run
  was executed, so profitability of the three specialists (potato harvester
  6.8M cents, beet lifter 8.5M cents, flower cutter 0.85M cents catalog prices)
  is not measured. The flower cutter is the only cheap specialist; the two root
  machines are large capital items whose single-window use is a real economic
  risk not modelled beyond acquisition-lead refusal for the beet lifter
  (`EQUIPMENT_LIFTING_CROP` in `tools/registry/machinery.ts`).

## Verdict

Repeatable in source structure; economic viability not verifiable without a run.

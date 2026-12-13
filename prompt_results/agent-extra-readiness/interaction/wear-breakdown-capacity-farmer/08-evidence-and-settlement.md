# Stage 8 - Evidence and settlement

Prompt stage 8: does a fixed-seed year show slots falling with condition and
cost charged, or is the fleet cosmetic?

## Is the fleet cosmetic?

**No.** The chain is live end to end at the source level: work wears the unit
(`machinery-system.ts:504`, `526`), condition gates the slot count and work rate
(`capacity.ts:391-413`, `machinery.ts:427-434`), grounding and breakdown ground
the unit and pause its orders (`machinery-system.ts:455-580`,
`capacity.ts:391-398`), repair withholds the slot for the modeled downtime and
posts a once-keyed ledger charge (`machinery-repair.ts:330-440`), and lay-up
removes the slot and posts its cost (`machinery-system.ts:2476-2588`). The
agent-visible readouts agree (stage 1).

The remaining defects are bounded: a phantom slot on an empty fleet (WB-01), a
dead manual lay-up branch (WB-02), repeatable lay-up charges (WB-03) and the
non-renewable parts resource / dealer inventory credit (WB-04).

## Probe design (not run in this batch)

Runtime probes, including the maintenance-shop style dispatcher probe the
prompt mentions, are forbidden by the batch rules. The fixed-seed probe to run
later:

Setup: `--seed 1`, standard realism ruleset, 365 days, the shipped opening
fleet.

1. `get_action_capacity`, `get_machinery_status` - record machines and slots.
2. `buy_machine` for one catalog unit; re-read capacity (expect unchanged until
   the delivery ordinal, then +1).
3. Create and work a field order for several phases until condition drops
   below 40; re-read capacity (expect one fewer machine, order paused/grounded
   with a notice).
4. `repair_machine` (dealer) - record quote, `readyTick`, cash and repair
   ledger postings; re-read capacity (still withheld until ready), then after
   the downtime (slot restored and paused order resumed).
5. Advance into the freezing season - expect `MACHINE_LAID_UP` notice and an
   8,500-cent repairs/cash entry per idle machine; capacity drops for the laid-up
   machines.
6. `draw_out_storage` (free) and run one more freezing night - expect a second
   8,500-cent charge on the same machine (WB-03 today).
7. `sell_machine` every unit - expect `get_action_capacity` `machines: 0`
   (today: 1, WB-01).
8. Use the single spare-parts lot for a yard repair, then try another yard
   repair - expect `PARTS_UNAVAILABLE` and no purchase path (WB-04).

Assertions to record: capacity, machine statuses, notices, ledger rows and
cash after each step. No assertion depends on a live model provider.

## Settlement

Wear affects the scored NAV (machine resale), repair and lay-up affect cash and
the ledger, and grounding affects dispatch. A 365-day NAV comparison was not
run. The source read shows settlement is real for repair/lay-up and absent for
wear/breakdown depreciation.

## Verdict

The fleet is not cosmetic: capacity rebinds on grounding, out-of-service,
undelivered and lay-up states, and finance is charged for the two paid actions.
The four findings above should be fixed before calling the slice fully correct.

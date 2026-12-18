# Gate 10 - Repeatable and economical

**Verdict: Not verifiable (no runtime authorized).** Source shows a second batch is reachable and
no harness fault was found on the paths read, but repeatability and profitability can only be
established by running seeds 1-3, which this audit does not do.

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | `buy_livestock` again after the first pen is sold; `manage_livestock`, `send_to_processing`, `process_livestock`, `sell_product` |
| Registration/availability predicate | Species cap counts live head across herds, so a sold-out pen frees the 60-head cap; `herdIdHighWater` prevents herd-id reuse |
| Handler | `registry-livestock-sales.ts#buyLivestock` (`allocateHerdId`, `existingIndex` replacement) |
| Engine mutation | New head/value/reserves on a fresh or existing herd row; new genetics records keyed by purchase sequence |
| Scheduler/Night caller | Processing receivables from batch 1 can still settle while batch 2 runs; per-day slot/usage keys are separate |
| Persisted state | `extendedSystems.herdIdHighWater`; herd rows; scheduled items; ledger |
| Observation/alert | Same readouts per herd id |
| Recovery action | Buy again; no free restock (`predationRecoveryPath` publishes `freeRestock: false`) |
| Buyer/disposal outlet | Same gates for the second batch |
| Ledger/NAV settlement | Purchase debits `livestock`, sale credits it; the second batch starts from its own cost basis |
| Source and evidence class | Symbols above; **source-verified** for reachability, **not verifiable** for execution |

## Source-derived repeatability

- After a full sale the herd row is spliced (auction/processor/send/process) or kept at zero head
  (`sell`). A new purchase either allocates a new `H-<n>` above the high-water mark or joins the
  zero-head row of the same species. Both paths preserve prior stamps (the joining path inherits
  quarantine/withdrawal - fail-closed).
- Processor slot and usage records are keyed by day, so a second batch on a later day is not
  blocked by the first batch's bookings.
- Processing receivables are `scheduled` rows, independent of the herd, and settle on their due
  day even after the pen is gone.
- Guard paths fail before mutation: over-cap buy, insufficient cash, unknown ids, sale-gate
  refusals and capacity refusals all return without posting.

## Economics (source-derived, not observed)

- Purchase 120,000 c/head at 380 kg; feed 10 kg/head/day at FCR 6 for ~162 days to 650 kg
  (~1,620 kg feed). At 30 c/kg that is ~48,600 c/head before labour, vet, bedding and manure.
- Terminal value depends on the outlet: 186,577 c (`send_to_processing`, prime),
  222,688 c (auction/`processor_delivery`, prime), 300,930 c (`process_livestock` + `sell_product`,
  prime - the FL-01 overstatement), with 28% grade haircuts for standard carcasses.
- So the enterprise is plausibly profitable on the carcass/live outlets and clearly overstated on
  the process+sell outlet; whether a specific seed is profitable is not asserted without runtime.

## Why it is not verified

No test, golden, dispatcher probe or provider run was executed. The 365-day repeatability claim and
the second-batch carry-over claim are structural (no reset path, no id reuse), not observed.

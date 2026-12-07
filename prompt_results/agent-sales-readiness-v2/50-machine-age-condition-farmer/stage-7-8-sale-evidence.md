# Stages 7-8 - Sale settlement and evidence

## Stage 7 - Sale settlement
Call the machine sale tool; confirm the engine-derived quote is authoritative
and a caller-supplied price is rejected.

| Gate | Evidence | Class |
|---|---|---|
| Sale tool | `sell_machine` (`tools/registry/machinery.ts:1445-1559`) | source-verified |
| Engine quote | `machineSaleQuoteCents(machine, state.clock)` (`machinery.ts:1773-1778` → `realisticResaleValueCents`) | source-verified |
| Caller price | handler reads only `machineId`; no price argument is consulted (`tools/registry/machinery.ts:1451-1503`) | source-verified |
| ignoredArgs echoed | **No** (finding AC-3) | source-verified |
| Work-order guard | `MACHINE_IN_USE` (`tools/registry/machinery.ts:1486-1492`) | source-verified |
| Settlement | `auctionSettlement(gross)` → cash debit, equipment credit, gain/loss (`:1496-1551`) | source-verified |
| Asset removed | `sellMachine(posted, machineId, proceeds, {cashAlreadyPosted:true})` (`:1553-1555`) | source-verified |

**Result: functional.** Price is engine-derived; a caller cannot set it. The
only gap is that ignored price args are not echoed.

## Stage 8 - Settlement and evidence
Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV
or buyer standing, or is the mechanic cosmetic?

| Channel | Evidence | Class |
|---|---|---|
| Cash | settlement posts `cash` debit (`tools/registry/machinery.ts:1504-1513`) | source-verified |
| NAV | machine leaves the machinery bucket, cash enters | source-verified |
| Receivables | none | source-verified |
| Buyer standing | direct sale does not touch reputation | source-verified |
| 365-day realization | not run | not re-probed |

**Result: not cosmetic.** The repair→condition→resale→NAV→sale chain is live
end to end in source. Economic summary: repair spend is recovered in NAV at the
same haircut basis as resale, so a repair is NAV-positive when the
condition-scaled uplift exceeds its cash cost (`repairNetNavCents`,
`machinery.ts:1082-1090`). Runtime: **not re-probed**.

# Stage 7 — Finance

**Status: PARTIAL.** Wear/fuel post through scheduler; breakdown and standard lay-up do
not post immediately. *Evidence: source-verified.*

`scheduler/index.ts#postWorkOrderCosts` (1691+) posts fuel and wear entries to the ledger
on work completion. Breakdown (`machinery-system.ts:389-412`) writes `outOfService`,
`readyTick`, `partsStatus` and notices but no ledger entry — cost is recognized only when
the agent repairs. Standard lay-up has no automatic cost without opt-in (stage 5).
`lat.md/machinery-labor.md#Machinery wear` describes repair pricing but not an immediate
breakdown debit. (committed-artifact + source-verified.)

Gap (LOW): a sudden breakdown is not immediately recognized in finance. **Fix:** add a
bounded diagnostic debit in the breakdown branch if immediate recognition is desired,
otherwise clarify the doc.

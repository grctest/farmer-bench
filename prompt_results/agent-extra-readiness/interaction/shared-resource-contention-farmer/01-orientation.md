# Stage 1 — Orientation

Does the status view surface the shared crew-day pool, booked share, quote and booking tools before reserving capacity?

## Intent (docs)

`lat.md/machinery-labor.md#Contractor capacity`: the physical pool is seeded per run and visible in the Morning briefing; standing is only a priority signal.

## Source-verified

- `tools/registry/machinery.ts#contractorMarketView:543-560` publishes pool, booked share, remaining %, quoted rate and next bookable week for both `get_contractor_market` and `get_machinery_status`. **[source-verified]**
- `get_contractor_market` / `book_contractor` / `cancel_contractor_booking` (`machinery.ts:3101`) are registered tools. **[source-verified]**

## Verdict

**Works.** The agent can quote the shared pool and reserve it through public tools. No finding on this stage.

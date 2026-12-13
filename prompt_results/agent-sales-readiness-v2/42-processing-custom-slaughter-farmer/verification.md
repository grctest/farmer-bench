# Verification - 42 processing custom slaughter farmer

## Method

- Source-only audit. Runtime **not re-probed** (no dispatcher probe, no seeded
  run, no live model provider), per `prompt_results/_rerun/RULES.md`.
- Read `README.md`, `lat.md/marketing-channels.md`, `lat.md/livestock.md`,
  `lat.md/compliance-trade.md` and the livestock sale sections referenced from
  them, plus the cited source files.
- Live caller chains traced:
  - `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1390`) ->
    `processorDeliverySlots` (`:1559`) -> `processorDeliveryAcceptance`
    (`:1722`) -> `processorTransportSettlement` (`:1779`) ->
    `withProcessorSlotBooking` (`:1905`) -> scheduled `processing` item
    (`:1860-1878`).
  - Night path `runMarketSystem` (`src/farmbench/engine/market-system.ts:553`)
    -> `settleDueProcessing` (`:1141`) -> `settleProcessingItems` (`:1154`).
  - `get_processor_queue` (`markets.ts:2058`) -> `manageProcessorQueue`
    (`src/farmbench/tools/livestock/registry-livestock-depth.ts:98`).
- Every finding cites a file/symbol pair and caller chain; no probe findings
  are claimed.

## Environment

- No Input/output error (EIO) was encountered on any path in this prompt.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence limits

- The receivable-to-cash lifecycle was traced statically through the night
  pass; no 365-day run was executed.
- Overbooking of a future pickup day is inferred from the day keys used in
  `withProcessorSlotBooking` and `processorBookedHead`, not observed.

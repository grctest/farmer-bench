# Stage 2 — Send tool

Question: is `send_to_processing` exposed, reachable and mutating herd and delivery state?

## What works

- **source-verified** `send_to_processing` is a registered markets tool (`src/farmbench/tools/registry/markets.ts:1389`), and also resolves the processor standing and blacklist before anything else (`:1397-1407`).
- **source-verified** It validates species/herd/head and pickup day (`:1412-1439`), resolves a readiness gate (`gate.lateSaleFeedWaste`), plans a slot (`:1550-1580`), rejects `NO_DELIVERY_SLOT` when the requested day is not accepted, runs `processorDeliveryAcceptance` (`:1715-1745`), validates transport condition/hours (`:1745-1785`), and settles welfare/transport multipliers (`:1785-1810`).
- **source-verified** It removes the head and book value from the herd (`removeHeadAndValue`, `:1830-1850`), appends a processing movement record, and books a `processing` scheduled receivable plus the livestock-sales ledger entry (`:1850-1920`).
- **source-verified** It refuses a herd that is not ready (with an enabling tool) and a rejected delivery with reasons.

## What is broken

- **source-verified** The receivable's due day is the pickup/slot day (`dueDay = slot.slotDay`, `:1880-1890`), so the "14-day receivable" is really a 14-day delivery lag; passing `pickupDay = today` makes it due immediately. It is not a fixed post-delivery payment term.

Fix: name the lag explicitly and model a separate payment term after delivery if that is intended.

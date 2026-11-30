# Stage 02 — Canonical destination

**Stage verdict:** Fully functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `canonicalDeliveryDest` maps ranked buyer → receiving key | `logistics.ts:230-238` | source-verified |
| Every band key has a canonical entry | built from `receiving.json` receiving rows (`:232`) | source-verified |
| Unknown buyers keep their own id (no shared alias) | `:237` | source-verified |
| Bookings and queues use the canonical key | `bookedDeliveryBu:536`; booking `:624`; `unifiedReceivingQueue:557` | source-verified |

**Trace:** buyer id → canonical key → `bookedDeliveryBu` → `SLOT_FULL` gate → delivery work order `productId` (`:689`). Bookings cannot be split across aliases.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `tools/registry/logistics.ts#canonicalDeliveryDest`. No dispatcher probe, live provider, `bun test` or full suite was run.

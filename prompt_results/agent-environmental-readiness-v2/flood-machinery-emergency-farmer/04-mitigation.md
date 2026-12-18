# Stage 4 — Mitigation

Question: can the agent move machines and sandbag stores, and does it mutate state?

## What works

- **source-verified** `respondToIncident` charges each action once per incident through `incidentResponseOnceKey` (~L432-440, L469-523), rejects repeats, checks cash, charges 1.5× once escalated (`INCIDENT_LATE_COST_MULTIPLIER`), and records the action on the incident (~L487-502).
- **source-verified** `applyPlaybookAssetEffect` now gives the flood actions real state effects: `move_machinery` stamps `floodSafe: true` on every machine (~L257-267) and `sandbag` stamps `floodProtected: true` on every structure (~L268-276). `applyFloodAssetExposure` honours both (`infrastructure-assets.ts` ~L1766-1848).
- **source-verified** `protect_flood_assets` (`registry/infrastructure.ts` ~L845-950) calls `protectAssetsFromFlood` (`infrastructure-assets.ts` ~L1670-1735), which stamps machines, structures and infrastructure assets; `payForSandbags` is required outside a flood window.

## Gaps

- Protection horizon is dead: `floodProtectedThroughDay`/`floodProtectedYearIndex` are written (~L1691-1714) and cleared by exposure (~L1772-1873) but never compared with the clock, so protection lasts until the next flood night, possibly years later.
- `protect_flood_assets` is free whenever any flood event is in state (`floodWindow`, ~L892-896) and otherwise charges one flat `SANDBAGGING_COST_CENTS` 25,000c for unlimited assets (~L910-947); re-protecting already-protected assets still charges.
- `pump` has no asset or water effect: `applyPlaybookAssetEffect` has no pump branch; its only value is containment (a smaller incident loss).
- Three flood writers replace `machinery` with `{ machines }`, dropping persisted `operatorQualifiedTiers`: `applyPlaybookAssetEffect` ~L260-265, `protectAssetsFromFlood` ~L1718-1720, `applyFloodAssetExposure` ~L1912-1915. `equipment-acquisition.ts` ~L35 reads that field to gate purchases.
- `check_cold_chain` on a power-outage incident marks every structure `coldStore: true` (~L277-285) — a permanent physical claim from an unrelated action that also halves later flood damage.
- `sandbag` protects structures only; the infrastructure assets flood damages (ditches, culverts, bins, wells, pumps) need the separate `protect_flood_assets` call, and the incident alert does not say so.
- `respondToIncident` returns `deadlineDay: clock.day + deadlineDays` (~L553), so every response appears to extend the deadline even though enforcement is `openedDay + deadlineDays`.
- A protected asset still has its protection consumed when the event already stamped it (`lastFloodDamageEventId === eventId` short-circuit, ~L1781 / L1827 / L1881).

## Fix

- Enforce the horizon in `applyFloodAssetExposure` (a stamp protects only through its day/year) and clear expired stamps on the Night pass; or delete the fields and document protection as consumed-once.
- Price `protect_flood_assets` per protected asset and stop charging when nothing new is protected.
- Give `pump` a bounded effect (drain ponded water/runoff stamps, reduce next-night exposure).
- Spread `...state.machinery` when writing machines.
- Remove the `coldStore` write from `check_cold_chain`; make cold stores real structures.
- Return the enforced deadline from `respondToIncident`.

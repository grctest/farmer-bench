# Stage 2 — Build (v4)

**Works.** `build_fish_pond` requires an owned field, refuses occupied fields and duplicate ponds, enforces the pond cap, returns `pondId` and `enablingTool:'stock_fish_pond'` on success and `enablingTool:'borrow_operating_line'` on insufficient cash (`src/farmbench/engine/animal-enterprises.ts:361-391`). **Fixed since v3 (F3):** capital is booked at full resale (`:426`), so build is NAV-neutral; the forced-liquidation haircut is the sole discount. The tool schema exposes `fieldId`/`acres` via `COMMON_TOOL_ARG_KEYS`.

**Still-open.** No `field.cropStand` conflict check (`:375-383`), so a pond can be built over a standing crop and agronomy will freeze it (F5). Source-verified, runtime not re-probed.

**Fix.** Reject standing crops in `buildFishPond`; add an `aquacultureUse` field seam to `assertExpansionState`.

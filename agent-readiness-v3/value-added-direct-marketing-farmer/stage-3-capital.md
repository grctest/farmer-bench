# Stage 3 — Capital

## Intended behavior

Lines are capital structures that add NAV and publish bounded daily capacity. Design: `buildPostharvestLine` "buys a line (also a structure for NAV)" and `buildProcessingLine` "posts capital and appends a NAV-bearing structure" ([lat.md/crop-operations#Specialty post-harvest and protected cultivation](../../lat.md/crop-operations.md#specialty-post-harvest-and-protected-cultivation), [lat.md/crop-operations#Value-added processing](../../lat.md/crop-operations.md#value-added-processing)). Holding NAV sums structures; scoring always reports both holding and forced-liquidation bases ([lat.md/scoring#NAV and outcomes](../../lat.md/scoring.md#nav-and-outcomes)).

## What works now

- `build_postharvest_line` (`src/farmbench/tools/registry/crop-animal-expansion.ts:61-87`) and `build_processing_line` (`src/farmbench/tools/registry/value-added-processing.ts:20-38`) are registered, phase `M/A/E`, and call the real builders. Both post a balanced equipment/cash ledger entry and append a structure (`src/farmbench/engine/postharvest.ts#buildPostharvestLine:108-174`; `src/farmbench/engine/value-added-processing.ts#buildProcessingLine:267-335`). Seed-1 probes: wash/pack → `OK {lineId:'POST-0-1', costCents:1200000}`; cheese → `OK {id:'VAL-cheese-0-1-1', costCents:9000000}`; curing → `OK {costCents:6800000}`. Cash falls by the exact capital amount in each case.
- **v2 F-08 partially closed for processing lines:** `buildProcessingLine` now sets `resaleValueCents: profile.capitalCents` (`value-added-processing.ts:299-306`), so a 9,000,000c cheese line adds 9,000,000c of structure value and holding NAV is unchanged on install (probe: NAV delta 0). Max line counts (`MAX_PROCESSING_LINES=6`, `MAX_POSTHARVEST_LINES=8`) and insufficient-funds/unknown-product guards are intact (`:190-193`, `postharvest.ts:82`).
- Capacity profiles are published through `get_postharvest_status` and `get_value_added_status`, and the installed line id/capacity is stored on the structure and line state (`postharvest.ts:122-167`, `value-added-processing.ts:299-330`).

## What is broken or missing now

- **Post-harvest lines are still booked at 50% of capital.** `src/farmbench/engine/postharvest.ts#buildPostharvestLine:157-167` sets `resaleValueCents: Math.round(profile.capitalCents * 0.5)`. Holding NAV counts structures at resale value (lat.md finance/scoring), so installing a 1,200,000c wash/pack line immediately destroys 600,000c of holding NAV. Seed-1 probe with correct `snapshot(session.run)` (the original `run` object is stale because the dispatcher replaces `session.run`): NAV 26,586,000c → 25,986,000c, delta **−600,000c**, structure `POST-0-1:600000`. This is v2 F-08 still open on the post-harvest half.
- **Capital intensity vs starting cash.** A seed-1 farm starts with 10,000,000c cash and a 5,000,000c operating line (probe). A cheese line costs 9,000,000c and a dairy herd plus parlor another 5,700,000c, so the agent must borrow and sequence carefully; there is no grant or NAV bucket that credits first-year line capital, which compounds the profitability problem in stage 7.
- No builder validates that a purchased line can actually be fed a raw lot; the capital is committed before the raw-supply dead ends (stage 2) are discovered.

## Exact fixes

1. `src/farmbench/engine/postharvest.ts#buildPostharvestLine:165`: set `resaleValueCents: profile.capitalCents` to match `buildProcessingLine` (`value-added-processing.ts:305`), or add a `capitalInvestedCents` NAV component that credits the difference. Re-check `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS.structures` so holding NAV is not below forced-liquidation basis after the change.
2. Add a pre-purchase check or observation hint tying `build_*_line` to the existence of a reachable raw-lot producer, so an agent does not sink 9,000,000c into a line it cannot feed.
3. Add a seed-1 regression asserting NAV is unchanged (or changes by a documented, intended amount) immediately after both builders.

# Stage 5 — Booking, lead time and capacity

**Stage verdict: Partially functional.** Offer IDs follow the specified formats and capacity is living, unreserved colonies; the one-contract-per-year rule is enforced by regeneration. Hive count is integer/positive and bounded, but the catalog `max_colonies` cap is only implicit and offer IDs are not stable across days.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| ID format `POLL-<year>-<field>-<start>-<end>` and fallback `POLL-<year>-<start>-<end>` | source-verified | `registry-apiary-contracts.ts:155,170` | PASS |
| IDs unique | source-verified | One offer per field/window; year bump when a contract exists (`:126-128`); duplicate-contract guard `invariants-livestock.ts:417,422-423` | PASS |
| Capacity = living, unreserved colonies | source-verified | `registry-apiary-contracts.ts:130-144` (maxHives), `:260-276` (accept selection) | PASS |
| `max_colonies` 30 respected | source-verified | Catalog `apiary.json:8`; colony creation caps at `rules.max_colonies` (`registry-livestock-bees.ts:128-132`, `registry-livestock-bees-actions.ts:874-878`) so `state.apiary.length ≤ 30`; offer `maxHives` is not itself capped | PASS (indirect) |
| `hiveCount` positive integer | source-verified | `Number.isSafeInteger(hiveCount) && hiveCount > 0` (`registry-apiary-contracts.ts:246-252`); `numberArg` (`registry-types.ts:320-327`) | PASS |
| At most one contract per target year per field | source-verified | Year bump on any existing contract (`registry-apiary-contracts.ts:126-128`); stale offer won't regenerate (`accept_contract` find, `:233-238`) | PASS (stricter than per-field: one per year globally) |
| Over-reservation / double booking fail safely | source-verified | `hiveCount > offer.maxHives` → VALIDATION_ERROR (`:253-259`); reserved set excludes colonies (`:260-267`); idempotency key (`dispatcher.ts:775-790`) | PASS |
| Offer ID stable across a phase boundary | source-verified | `pollinationOffers` recomputes start/end from live weather/GDD (`:69-92`), embedded in ID (`:155,170`) | **FAIL (BP-09, Low)** |

## Full trace

- **Public tool/action + exact schema.** `offers`/`accept_contract` keys `offerId`, `hiveCount`, `fieldId`, `cropId`, `action` — all admitted by generated + validation schemas (`input-schema-fallbacks.ts:462-463`; `tools/registry.ts:315-324`). No `offer_id`/`hive_count` snake aliases (`registry-types.ts:206-269`).
- **Registration/availability predicate.** `apiary.ts:41-53`, M/A/E, single registration, duplicate guard `registry.ts:431-441`.
- **Handler.** `registry-apiary-contracts.ts:199-227` (offers), `:228-324` (accept). Capacity/ID logic `:130-180`; validation `:239-283`.
- **Engine mutation.** Append contract + seams only on success; rejections return unchanged `state` (`:239-259,277-283`).
- **Scheduler/Night caller.** None at booking; settlement at Night after `endDay` (stage 10).
- **Persisted state + invariants.** Contract ID uniqueness checked `invariants-livestock.ts:417-423`; colony membership `:449-460`; accepted-shape `:461-469`.
- **Observation/alert.** `inspect_contracts` reveals contracts (`registry-apiary-contracts.ts:192-198`); no offer list in observation.
- **Ledger/NAV settlement.** No fee at booking; see stage 10.
- **Evidence class:** source-verified; runtime not re-probed.

## Findings

- **BP-09 (Low)** — stale-offer race produces a generic `pollination offer is unavailable` rejection with no fresh offer ID. See `findings-and-fixes.md`.

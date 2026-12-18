# Inventory truth: head, value and NAV after a projection call

Design reading: `lat.md/scoring.md#NAV and outcomes` makes NAV the single source of truth and
names `zone-observability.ts#livestockNavValueCents` as the terminal herd-value authority
(health/condition/head ratios capped, falling back to raw `valueCents`). `lat.md/livestock.md#Herds`
requires sale and loss paths to settle removed book value through the common ledger.

## Source map (source-verified)

- `assertStateInvariants` — `src/farmbench/engine/state/invariants.ts:127`. It runs after every
  tick (`tick.ts:117`) and after every mutating tool call in the dispatcher
  (`src/farmbench/runner/dispatcher.ts:1618-1626`), where a violation becomes a
  `VALIDATION_ERROR` with reason `INVARIANT_VIOLATION` instead of committing state.
- Herd head/value/feed-reserve are part of the checked summary labels
  (`invariants.ts:1582-1589`); herd scalar seams, sire projection bounds and movements are
  checked in `invariants-livestock.ts:200-237` and `:339-381`.
- `get_genetics` is registered `readOnly: true` (`advanced-systems.ts:2874`), and its handler
  returns the input `state` unchanged (`registry-livestock-depth.ts:968-992`).
- Herd NAV at scoring: `livestockNavValueCents` in `src/farmbench/engine/zone-observability.ts`,
  consumed by `scoring.ts#environmentalQualityBreakdown` (per `lat.md/scoring.md#NAV and outcomes`).

## Runtime probe (runtime-probed, seed 1)

| Step | Result |
|---|---|
| `get_herd_status {herdId:"H-001"}` | `head: 60`, `speciesId: layer` |
| `get_nav_breakdown {}` | `basis: holding`, `totalCents: 22511000`, `components.livestock: 48000` |
| `get_genetics {herdId:"H-001"}` | `OK` (read-only projection returned) |
| `get_herd_status` after | `head: 60` (unchanged) |
| `get_nav_breakdown` after | `totalCents: 22511000`, `components.livestock: 48000` (unchanged) |

No receivable, inventory or cash bucket moved. Nothing in the successful result exposed a
projected head count as inventory.

## Conclusion

Head count and NAV match the persisted herd record after the projection call. The runtime
evidence agrees with the source: there is no write path from a projection into state.

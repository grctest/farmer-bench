# Pollination truth — hive-multiplier farmer

## Verdict

**Guarded.** Pollination yield and contract settlement derive from live colonies; a phantom id cannot earn a fee.

## Design intent (lat.md)

- `lat.md/enterprise-economics.md#Apiary quality` (`:19-25`) says honey grading and forage gates are pure, state-independent helpers and that a grade downgrade cuts payable cash.
- `lat.md/livestock.md#Apiary` (`:35`) says `[[src/farmbench/engine/bees.ts#pollinationFactor]]` converts effective hives into crop benefit; `:59-63` defines the 25% booking fallback.
- `lat.md/tool-domains.md#Bee and apiary actions` (`:61-67`) says `establish` is catalog-gated by `max_colonies` and allocates a deterministic id with a high-water mark.

## Source verification (source-verified, constant runtime-probed)

- `src/farmbench/engine/bees.ts:574-599` — `pollinationFactor({cropId, effectiveHives, acres, forageWeather})` validates inputs, then computes `coverage = min(1, effectiveHives / (acres × requiredHivesPerAcre(cropId)))` and a bounded factor `1 ± 0.15 × sensitivity`. A zero-hive call yields the negative bound; there is no contract flag parameter.
- `src/farmbench/engine/bees.ts:667` — `effectiveHives(...)` derives the count from the persisted apiary (live colonies with population/health), so a dead or phantom id is excluded.
- `src/farmbench/engine/bees.ts:1520-1535` — pollination-contract settlement uses `fulfilledColonies` derived from live apiary entries (`apiary.some(entry => entry.colony.id === colonyId && population > 0 && healthPct > 0)`, `:1480-1487`); when zero, `settlementKind = 'booking'` and the payable is `feeCentsPerHive × colonyIds.length × POLLINATION_BOOKING_FEE_SHARE`.
- `src/farmbench/engine/apiary-booking-fee.ts:2` — `POLLINATION_BOOKING_FEE_SHARE = 0.25`; checked by `state/invariants-livestock.ts:575` so a settled contract's `settlementCents` recomputes from its kind.
- `src/farmbench/engine/market-sale-paths.ts:205` — `settledLotPriceCents` is the authoritative payable price for graded lots; honey grade feeds it through `apiary-quality.ts#honeyGrade`.

## Observed state changes / rejection codes / score effects

- **Runtime-probed (pure constant, no model provider):** `POLLINATION_BOOKING_FEE_SHARE` → `0.25`. The `pollinationFactor` zero-hive result was **not** probed; its formula is quoted from source.
- **Source-verified:** a hive id that is not backed by a live colony cannot appear in `effectiveHives` or `fulfilledColonies`, so it earns neither the yield multiplier nor more than the fixed 25% booking share. The booking share itself is a documented entitlement for a signed-but-undelivered contract, not a leak.
- **Rejection codes:** none specific; `CAPACITY_EXCEEDED` at `max_colonies` and `INSUFFICIENT_INVENTORY` for a missing `colony-split` lot bound the number of billable hives.
- **Score effect:** pollination fees and honey lots follow real colonies and grade; duplicate/high-water-mark invariants prevent a reused id from carrying another colony's value.

## Gap

No functional gap. Note that the 25% booking fallback pays a contract that books zero colonies; that is intended by `lat.md/livestock.md#Pollination booking-fee fallback` and the scoring invariant, not a finding.

## Fix direction (prose only)

None required. Optional: publish `effectiveHives` and `fulfilledColonies` alongside the settlement in `get_apiary_quality` so an agent can reconcile fee and presence.

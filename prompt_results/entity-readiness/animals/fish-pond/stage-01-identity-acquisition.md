# Stage 1 — Identity and acquisition (bounded enterprise)

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Fish is an enterprise, not a species | `src/farmbench/engine/animal-enterprises.ts:177-212`; `catalog/animals.ts:17` (no fish row) | source-verified |
| `POND_CAPITAL_CENTS_PER_ACRE=400000`, `FINGERLING_COST_CENTS=200`, `FISH_FEED_CENTS_PER_FINGERLING=100`, `MAX_FISH_PONDS=20`, `MAX_FINGERLINGS_PER_ACRE=500` | `animal-enterprises.ts:45-47`, `:115-119` | source-verified |
| `buildFishPond` enforces cap/field/cash and books capital | `animal-enterprises.ts:606-689` | source-verified |
| Fish absent from `ANIMAL_IDS` | `catalog/schemas.ts` | source-verified |

## Full trace

- **Public tool / exact schema.** `build_fish_pond(fieldId, acres)` — bound handler `buildFishPond`.
- **Registration / availability.** Provider-visible enterprise tools in their domain; no generic livestock purchase path exposes fish.
- **Handler.** Rejects non-positive/non-finite acres `VALIDATION_ERROR`, 21st pond `POND_LIMIT_REACHED`, unknown field `UNKNOWN_FIELD`, non-owned parcel `FIELD_NOT_OWNED`, occupied field `FIELD_UNAVAILABLE`/`FIELD_ALREADY_PONDED`, acres>field `CAPACITY_EXCEEDED`, unfunded `INSUFFICIENT_FUNDS`; on success posts `equipment`/`cash` and adds a structure with `resaleValueCents=capital`.
- **Engine mutation.** Pond record appended to `extendedSystems.aquaculture.ponds`.
- **Night caller.** `advanceAquacultureNight` stamps growth/mortality.
- **State + invariants.** Pond ids unique against structures/ponds; head/reserves bounded.
- **Observation / alert.** `get_fish_pond_status` publishes siting and caps.
- **Ledger / NAV.** Capital debited once; structure counted in NAV.
- **Exact source symbols.** `buildFishPond` `animal-enterprises.ts:606`; `MAX_FISH_PONDS` `:115`; `MAX_FINGERLINGS_PER_ACRE` `:118`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Over-capital/unfunded/21st pond refused before mutation. Pass.
- FP-03: constant names differ slightly from brief; values match. Low drift.

# Verification - crops-only farmer

## Checked this session (source-verified)

- `src/farmbench/tools/registry/markets-tool-sell-spot.ts:124` `sellSpotToolEntries` registered; preflight lot at `:287-300`; settlement lot at `:402-420`; both call `lotConsumptionBlock`.
- `src/farmbench/engine/observe.ts:134` `PERSONA_CRITICAL_OPPORTUNITY_IDS`, `:731-777` reservation and `personaCritical` flag.
- `src/farmbench/engine/scenario.ts:414` `attachRealismZonesToField`, applied at `:740`.

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized). No 365-day crops-only run.
- Scheduler, harvest/storage and tending stages were traced through lat.md owners plus named symbols, not every handler line.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.

## Residual risk

- The crops-only lifecycle driver exists but its band is `provisional-interim`; absence of a committed crops-only margin is the finding.

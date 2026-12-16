# Verification - intercrop-grazing-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| Grazing adds feed reserve value at 30 c/kg while charging 0.4 c/kg/ha | source-verified |
| Grazing adds manure to the herd and manure N to the field | source-verified |
| Termination uses the companion profile credit, not `coverCropNitrogenCredit` | source-verified |
| Competition applies only for the first 60 days | source-verified |
| Grazing records cap at 8 with a hard refusal | source-verified |
| `fieldDecisionProjection` emits `cover_ready` with `terminate_intercrop` | source-verified |

## Not proved

- Dispatcher success of the grazing call (runtime).
- Exact NAV delta in a live run (source arithmetic already shows the mint's direction and magnitude).
- Profitability of the companion system before and after the fix.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: record NAV, graze 1,000 kg/ha on a 40-acre field for one day, and record NAV again with no other activity. Current code should show a large positive delta; the fixed code should show only the priced labour and measured animal gain.

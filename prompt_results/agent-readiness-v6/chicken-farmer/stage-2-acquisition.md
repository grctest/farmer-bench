# Acquisition — chicken farmer

**Verdict: Fully functional for technical acquisition — economics unproven (CHK-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `buyLivestock` (`registry-livestock-sales.ts`), `order_input`, `manage_poultry` | canonical `layer`/`broiler` + aliases | source-verified |
| Reachable | confined/range housing caps, cash, deliveries | `checkHousingCapacity` live | source-verified |
| Executed | purchase returns herd id + starter reserves | reserves from `livestock-reserves.ts` | source-verified |
| Pending inputs | delivery day + `pendingInputs` | live | source-verified |
| Economics | no layer-only margin band | CHK-01 | committed-artifact |

## Trace

Buying chicks/pullets and feed is live with housing caps and starter reserves; the returned herd id and reserves are real. No profitability claim (CHK-01).

## How to fix

Publish a catalog-derived layer/broiler margin band in `profit-levers.ts#profitLeversToolEntries`.

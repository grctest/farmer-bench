# Stage 3 — Fee authority

**Verdict:** Fully functional. The calibrated per-hive fee is the live price; caller and channel-gate overrides are not accepted.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Live calibrated fee | `src/farmbench/engine/calibrated-livestock.ts#calibratedPollinationFeeCentsPerHive:342` | source-verified | pass |
| Offer fee source | `registry-apiary-contracts.ts#pollinationOffers` from catalog apiary rules | source-verified | pass |
| Acceptance uses offer fee | `registry-apiary-contracts.ts:427` sets `feeCentsPerHive: offer.feeCentsPerHive` | source-verified | pass |
| Settlement uses calibrated band | `bees.ts:1578-1581` records `calibratedFeeBandCentsPerHive`/`calibratedFeeMidpointCentsPerHive` | source-verified | pass |

## Complete trace

- **Exposed:** fee is not an agent-supplied argument; offer ids generated from bloom windows.
- **Reachable:** valid offer id and positive-integer hive count within `maxHives`.
- **Executed:** handler copies offer fee into contract; settlement recomputes from state.
- **Effective:** no caller price path found; channel-gate arguments ignored/echoed.
- **Observable/recoverable:** fee band and calibrated midpoint disclosed in settlement data.
- **Settled/durable:** fee persists on contract; invariants bound it.
- **Repeatable/economical:** repeat offers use the same authority; fee direction is now correct (F100-01 resolved).
- No finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: F100-01 resolved — rent-out posts `debit cash / credit custom_work`. Current symbols: `bees.ts` rent-out branch, `rentedHivesForField`, `cancel_contract`, `invokeApiaryTool`, `apiarySeams`. Historical stage analysis above is retained.

# Stage 3 — Fee authority

**Verdict:** Fully functional. The calibrated per-hive fee is the live price; caller and channel-gate overrides are not accepted.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Live calibrated fee | `src/farmbench/engine/calibrated-livestock.ts#calibratedPollinationFeeCentsPerHive` | source-verified | pass |
| Offer fee source | `registry-apiary-contracts.ts#pollinationOffers` builds offers from catalog apiary rules (:66-130, :186) | source-verified | pass |
| Acceptance uses offer fee | `registry-apiary-contracts.ts:427` sets `feeCentsPerHive: offer.feeCentsPerHive` | source-verified | pass |
| Settlement uses calibrated band | `src/farmbench/engine/bees.ts:1559-1562` records calibrated band/midpoint | source-verified | pass |

## Complete trace

- **Exposed:** fee is not an agent-supplied argument; offer ids are generated from bloom windows.
- **Reachable:** requires a valid offer id and positive-integer hive count within `maxHives`.
- **Executed:** handler copies the offer fee into the contract; settlement recomputes from state.
- **Effective:** no caller price path found; channel-gate arguments are ignored/echoed rather than used.
- **Observable/recoverable:** fee band and calibrated midpoint are disclosed in settlement data.
- **Settled/durable:** fee persists on the contract; invariants bound it.
- **Repeatable/economical:** repeat offers use the same authority; fee direction (revenue) is the separate F100-01 defect.
- No finding in this stage.

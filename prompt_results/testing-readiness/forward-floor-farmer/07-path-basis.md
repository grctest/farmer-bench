# Forward-contract path: basis

## Path covered

- Tool: `sign_marketing_contract { type: 'basis' }` — `src/farmbench/tools/registry/markets.ts` (line 862) → `signForwardContract`.
- Settlement: `effectiveBasePrice = deliverySpot + contract.basisCentsPerUnit`.
- Inputs: `basisCentsPerUnit` / `basis`; optional `signalRef` (mutually exclusive with caller basis).
- A caller `floorPriceCentsPerUnit` / `floor` is unused for this type and echoed.

## Relevant docs

- `lat.md/marketing-channels.md#Forward contracts and collections` — "clamps caller floors and basis spreads to `FORWARD_TERM_BANDS`".
- `lat.md/events-markets.md#Contracts and futures` — basis variant and basis signal.
- `lat.md/tool-domains.md#Argument normalization`.

## Observed behaviour (seed 1)

| Input | Result | Stored term |
|---|---|---|
| `basisCentsPerUnit: 9999` | `OK`; `ignoredArgs: ['basisCentsPerUnit','basis']` | `basisCentsPerUnit: 50`, `appliedBasisCentsPerUnit: 50`, `priceCentsPerUnit: 460` |
| `basisCentsPerUnit: -9999` | `OK`; basis ignored | `basisCentsPerUnit: -50` |
| `basisCentsPerUnit: 12` | `OK`; no ignored | `basisCentsPerUnit: 12` |
| `basisCentsPerUnit: 50` / `51` | `OK` / `OK` | `50` / `50` + ignored (inclusive) |
| `basis` + `floorPriceCentsPerUnit: 999999` | `OK`; floor echoed | floor unused |

- `basisFeeCents` is charged at signing (`100` c for the qty 100 probe), matching `CONTRACT_FEE_BANDS.basisLock`.
- The stored base price is spot (`460`); at delivery the basis contract adds the bounded spread to the delivery spot, so an unbounded spread cannot inflate the payable.

## Rejection codes

- Out-of-band basis is **clamped, not rejected**, with `ignoredArgs` reporting the key.
- `VALIDATION_ERROR` for non-integer basis (`basis contracts require integer basisCentsPerUnit`).
- `signalRef` combined with a caller basis is rejected with `VALIDATION_ERROR`; `signalRef` on a non-basis type is rejected.

## Score effects

- Basis signing fee: `100` c for the probe (contract fee band).
- No receivable is posted by signing; delivery settles at spot + bounded basis.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **PASS** — basis is clamped to ±50 c/bu and the engine term is applied.

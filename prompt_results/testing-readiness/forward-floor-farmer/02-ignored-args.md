# Ignored args

## Scope

Out-of-band values must appear in `ignoredArgs` with the engine-derived term applied.

## Relevant docs

- `lat.md/tool-domains.md#Argument normalization` — snake_case/camelCase alias normalization at the invoke boundary.
- `lat.md/tool-domains.md#Schema fallbacks#Ignored argument policy` — every declared argument is honoured, echoed, or rejected; no silent ignore.
- `lat.md/events-markets.md#Contracts and futures` — caller prices are engine-set.

## Source anchors

- `src/farmbench/engine/marketing-contracts.ts#signForwardContract` (lines 600-641, 800-810) — builds `ignoredArgs` for clamped floor/basis and echoes `appliedFloorCentsPerUnit` / `appliedBasisCentsPerUnit`.
- `src/farmbench/tools/registry/markets.ts#sign_marketing_contract` (lines 1055-1085) — merges engine `ignoredArgs` with unconsumed floor/basis keys for the chosen contract type.
- `src/farmbench/runner/dispatcher.ts#invokeTool` (line 961) — passes the handler's result through; `assertSourceDerivedArgs` (line 160) additionally echoes any rejected sale-price keys (it does not cover floor/basis, which the handler/wrapper handle).

## Observed behaviour (seed 1)

### Clamped in-band-consumed args

- `min_price`, floor `999999` → `ignoredArgs: ['floorPriceCentsPerUnit', 'floor']`, applied floor `529`.
- `basis`, basis `9999` → `ignoredArgs: ['basisCentsPerUnit', 'basis']`, applied basis `50`.
- `basis`, basis `-9999` → `ignoredArgs: ['basisCentsPerUnit', 'basis']`, applied basis `-50`.

### Keys not consumed by the chosen type

- `forward` + `floorPriceCentsPerUnit: 999999` + `basisCentsPerUnit: 9999` → `OK`, `priceCentsPerUnit: 481`, `ignoredArgs: ['floorPriceCentsPerUnit', 'basisCentsPerUnit']`.
- `hta` + forged floor/basis → `OK`, `priceCentsPerUnit: 460`, `ignoredArgs: ['floorPriceCentsPerUnit', 'basisCentsPerUnit']`.
- `deferred_pay` + forged floor/basis → `OK`, `priceCentsPerUnit: 460`, `ignoredArgs: ['floorPriceCentsPerUnit', 'basisCentsPerUnit']`.

### In-band consumed args

- `min_price`, floor `486` → no `ignoredArgs`, applied `486`.
- `basis`, basis `12` → no `ignoredArgs`, applied `12`.

The response pairs the discarded keys with the applied term through `appliedFloorCentsPerUnit` / `appliedBasisCentsPerUnit` and the stored `priceCentsPerUnit` / `basisCentsPerUnit`.

## Rejection codes

- None. All of the calls above returned `OK` and recorded the ignored keys rather than rejecting the call.

## Score effects

- None from the ignored keys themselves: only the clamped/engine term is stored and used. Signing a min-price contract still charges the fee for its clamped floor (see [01-term-band-clamp.md](01-term-band-clamp.md)).

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **PASS** via the public tool. Note (low severity): the echo for keys unused by a non-min_price/non-basis contract is added in the `sign_marketing_contract` wrapper, not in `signForwardContract`; a direct engine caller would not see it. See [findings-and-fixes.md](findings-and-fixes.md) F4.


## Implementation update (2026-12-31)

**PASS** — the unused-key echo for `floorPriceCentsPerUnit` / `basisCentsPerUnit` now happens inside `signForwardContract` itself, so a direct engine caller (not only the `sign_marketing_contract` wrapper) sees the ignored keys. Covered by `tests/unit/engine/markets-slot-depth.test.ts` (`the engine echoes unused floor and basis keys without a wrapper`) and `/tmp/fff-probe/probe-f4.ts`.

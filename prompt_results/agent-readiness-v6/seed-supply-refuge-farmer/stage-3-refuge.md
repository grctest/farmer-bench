# Stage 3: Refuge — seed-supply-refuge-farmer

## Stage verdict

Not functional (gate unreachable)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Order-time `refugeOrderGate` wired in `inputs.ts:309` | source-verified |
| Reachable | Requires a signed refuge-requiring programme | source-verified |
| Executed | Math/codes complete but never triggered in standard catalog | source-verified |
| Effective | No programme document carries `refuge` (M-64-2) | source-verified |
| Observable | Notice text claims a planting-side block (M-64-3) | source-verified |
| Settled | No gate at settlement | source-verified |
| Repeatable | No planting-side check (M-64-3) | source-verified |

## Trace (source-verified)

`refugeOrderGate` is called at order time with `product`/`quantity`/`refugeAcres`/`refugeTotalAcres`, and `REFUGE_REQUIRED_PCT=0.2` with `REFUGE_SHORTFALL` codes exists. But no `SPECIALTY_PROGRAMME_TERMS.documents` list contains `refuge`, so `refugeRequirementForSeedProduct` always returns undefined and the gate cannot fire. The shortfall notice claims a planting-side block no planting registration implements.

## Positive path

A signed refuge programme would return `REFUGE_SHORTFALL` below the share.

## Negative / guard path

An ordinary IP programme stays unconstrained; a shortfall is not blocked at planting (M-64-3).

## Exact source symbols

- `engine/input-market.ts#refugeOrderGate#refugeRequirementForSeedProduct#seedOrderRefugeCheck#placeInputOrder`
- `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS#REFUGE_REQUIRED_PCT`

## Stage finding

**M-64-2 / M-64-3 (Medium):** unreachable gate and misleading notice.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

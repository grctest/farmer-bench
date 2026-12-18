# 02 - Ignored args

## Intent (docs)

- `lat.md/tool-domains.md#Ignored argument policy`: every declared tool argument is honoured
  by its handler, echoed in the result, or rejected - no argument may be silently ignored.
- `lat.md/marketing-channels.md#Forward contracts and collections`: out-of-band values are
  reported so the agent sees the engine applied its own term.

## Source truth

`src/farmbench/engine/marketing-contracts.ts#signForwardContract` returns
`ignoredArgs` in its success data (lines 701-717) for:

- `floorPriceCentsPerUnit`/`floor` when a min-price floor was clamped (lines 589-591);
- `basisCentsPerUnit`/`basis` when a basis was clamped (lines 596-598).

`src/farmbench/tools/registry/markets.ts#sign_marketing_contract` (lines 632-657) merges
those with caller floor/basis keys that the selected contract type does not consume, and
returns the union once. `basePriceCentsPerUnit` is not a caller argument: the handler
passes the catalog crop base price (line 600), so there is no silent caller drop there.

## Assessment

Pass for the prompt's forged terms: an out-of-band floor or basis is both clamped and
reported, with the engine term in the contract data (`appliedFloorCentsPerUnit` /
`appliedBasisCentsPerUnit`). A caller cannot get a clamp without a disclosure.

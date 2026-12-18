# 04 - Absence codes and doc parity

Requirement: each unavailable seam must return a specific code or a documented absence, never a silent success (`src/farmbench/tools/tool-codes.ts`).

## Observed codes (runtime-probed, seed 1)

| Call | Result |
|---|---|
| `get_perennial_status` (no blocks) | `OK` with `{blocks: [], alerts: 0, horizonWarning: null}` - documented absence |
| `get_fish_pond_status` (no ponds) | `OK` with `ponds: []` plus published economics |
| `stock_fish_pond` (missing args) | `NOT_FOUND`, `rawCode: UNKNOWN_ID` |
| `sell_fish` (missing args) | `INVALID_QUANTITY` |
| `order_input` with an unparsed product id | `NOT_FOUND`, `rawCode: UNKNOWN_ID` |

No probed call returned `OK` while pretending to have performed unavailable work.

## Code inventory (source-verified)

`src/farmbench/tools/tool-codes.ts` registers the boundary and handler codes. `NOT_BEARING`, `ALREADY_HARVESTED`, `NO_PERENNIAL_BLOCK`, `REFUGE_REQUIRED` and `REFUGE_SHORTFALL` are all registered (`NOT_BEARING` at 269, refuge codes at 373-374). `NOT_IMPLEMENTED` is registered at 342 but no handler in `src/farmbench` emits it: a grep finds only the registry comment (`tools/registry.ts`, 130) describing the placeholder branch. Intentionally absent seams therefore surface as generic codes (`NOT_BEARING`, `PRECONDITION_FAILED`, `NOT_FOUND`) rather than one product-decision code.

## Doc parity

- `lat.md/marketing-channels.md` lines 147-151 matches the fish resolver, including the fallback.
- `lat.md/crops.md` lines 142-152 matches the perennial profile/view/harvest behavior, including the explicit horizon.
- `lat.md/tools.md` line 53 does **not** match the first-order refuge attestation path (see 03).

See finding F4 for the unused code.

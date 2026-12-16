# Findings and fixes - aquaculture fish-pond farmer

Source-only audit; no runtime probe. F14-04 is retained from the prompt; F14-05/F14-06 are new.

## F14-04 (Medium) - `sell_fish` ignores the caller lot id and sells FIFO

- Claim (source-verified): `sellFish(state, quantityLb, clock)` (`src/farmbench/engine/animal-enterprises.ts:1550`) has no lot parameter and iterates every fish lot in inventory order (`:1558-1624`); the tool comment says the caller lot id is ignored (`src/farmbench/tools/registry/crop-animal-expansion.ts:669-671`).
- Effect: an agent cannot choose the lot whose grade/value it inspected, so the best lot cannot be sold first and the sale identity is not honoured.
- Fix: add an optional `lotId` to `sellFish` and, when supplied, consume only that lot (fall back to FIFO with an explicit `ignoredArgs` echo only when omitted).
- Positive regression: selling a named grade-A lot consumes that lot and leaves the grade-C lot.
- Negative regression: an unknown `lotId` returns `UNKNOWN_LOT` with no cash movement.

## F14-05 (Medium) - One dead fish lot blocks every healthy sale with a non-remediating tool

- Claim (source-verified): `sellFish` refuses the whole call with `DEAD_FISH_NOT_SALEABLE` and `enablingTool: 'harvest_fish_pond'` if any fish lot has zero quantity or grade `dead` (`animal-enterprises.ts:1562-1575`). Harvesting cannot remove a dead lot, and no fish disposal tool exists.
- Effect: dead stock strands all saleable fish; the named remedy is wrong, so the agent loops.
- Fix: skip zero-quantity lots, and for `dead` lots either exclude them from the saleable set or add a paid disposal action (mirroring `disposeExpiredGradedLot`) with the correct enabling tool.
- Positive regression: a dead lot plus a healthy lot sells the healthy pounds.
- Negative regression: the dead lot still cannot be sold for cash and is reported in the readout.

## F14-06 (Low) - Lien guard lives only in the tool wrapper

- Claim (source-verified): `fishLienSaleGuard` is called in `crop-animal-expansion.ts:672`; `sellFish` itself (exported through `src/farmbench/public/engine.ts:961`) performs no lien check.
- Effect: any direct engine caller bypasses the pledged-collateral gate, while the dispatcher path is safe. A trust boundary in a public export should not depend on the caller.
- Fix: move or duplicate the guard inside `sellFish` (pass `programsState.applications`) so every caller enforces it.
- Positive regression: a pledged fish lot is refused by both the tool and a direct engine call.
- Negative regression: an unpledged lot settles identically through both paths.

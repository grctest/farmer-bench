# Stage 1 — Orientation

**Question.** Does `buildObservation` surface parcels, structures, growing crops and the sale tool? **Verdict: PARTIAL.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `src/farmbench/engine/observe-views.ts:1115-1155` builds `slices.assetSales.parcels` with `parcelId`, `quoteCents`, `basisCents`, `netCashCents` and `enablingTool:'sell_land'` (`:1122-1132`), plus `structures` with `resaleValueCents`, `condition` and `enablingTool:'get_structure_status'` (`:1135-1143`).
- `[SV]` The registered structure sale tool is `sell_structure` (`structures.ts:135`, registered at `registry.ts:134`), so the advertised `get_structure_status` is a read tool, not the sale action.
- `[SV]` `slices.auctions.land` (`:825-845`) reports land lots separately; growing crop stands are carried on fields and checked at sale time (`leases.ts:785-812`).

**Finding (MEDIUM).** `observe-views.ts:1142` should advertise `sell_structure`; otherwise an agent may conclude structures are unrealizable. **Fix:** change the enablingTool to name the sale tool (and optionally add `growingCropBlocksSale` per parcel).

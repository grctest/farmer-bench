# Stage 1 — Orientation (pollination-contract timing)

**Intent.** The agent must see offer windows and crop bloom stages before accepting (`lat.md/livestock.md#Apiary`, `lat.md/events-markets.md`, `lat.md/crops.md`).

**Source-verified [S].** `manage_bees offers`, `inspect_contracts` and `get_field_status` are registered tools. Observation surfaces projected flowering day and contract windows (`registry-apiary-contracts.ts:133-157` basis text; `observe.ts` field stages). `ApiaryObservation` carries delivery/settlement basis including `bloomOverlapDays`.

**Findings.**
- **Low (F38-04) [S]** — `get_apiary_quality` omits `bloomOverlapDays`/`deliveryBasis`, so the primary quality tool cannot confirm whether a rental overlaps bloom. **Fix:** add both fields.
- **Medium (F38-03) [S]** — the offer window embedded in `offerId` can shift as GDD accrues, so the window the agent oriented on may go stale. **Fix:** stable offer identity.

**Resolved:** offer/contract/field-status tools are registered and bloom stages are observable.

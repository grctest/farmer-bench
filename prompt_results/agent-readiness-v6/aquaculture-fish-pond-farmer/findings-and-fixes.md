# 14 Findings and fixes
Source-verified in current source. Regression scenarios are **proposed only** (nothing executed).

## F14-04 (Medium, still open — prompt lead re-verified, mechanism updated)
`sell_fish` does not bind sale to a caller-selected lot. Tool invoke tools/registry/crop-animal-expansion.ts:664-685 reads only `quantityLb`; engine `sellFish` engine/animal-enterprises.ts:1574 takes no `lotId` and consumes lots FIFO :1606-1648. The prompt note said lotId was used only for the lien guard; current code ignores lotId entirely (lien guard runs over all inventory :670-673, comment :668-669). Compounding friction: the per-lot consumption block inside the FIFO loop :1608-1611 means a grade-C lot (UNSOUND_LOT, `fishLotConsumptionBlock` :1567) reached first aborts the entire sale — an immature early harvest (<60 growth-days mints grade C, stage 5) therefore poisons subsequent sales of good lots until removed, with no lot-targeted workaround.
- Fix: add optional `lotId` to `sellFish` signature in `src/farmbench/engine/animal-enterprises.ts#sellFish` (validate lot exists, productId fish, unit lb; consume only that lot, prorating value), and thread `lotId` through the `sell_fish` invoke in `src/farmbench/tools/registry/crop-animal-expansion.ts` (lien guard then checks that lot). Keep FIFO as the no-lotId default. Emit a harvest-time warning data field when immature grade C is minted in `harvestFishPond`.
- Proposed positive regression: two lots (A 100 lb first-listed C 50 lb second — order reversed), `sell_fish {quantityLb:100, lotId:<A>}` settles A-lot value exactly once, C lot untouched.
- Proposed negative regression: `sell_fish {lotId:<C-grade>}` returns UNSOUND_LOT with no ledger/inventory change; unknown lotId returns UNKNOWN_ID non-destructively.
- Historical note: prompt lists F14-01/02/03/05/06 as fixed/re-verified in a prior window. In current source, the double-advance concern (stage 4) and work-order activation gating (stage 5) are indeed consistent with closure; this audit does not re-open them. (F14-02 below is a *new* numbering in this audit, unrelated to the historical F14-02.)

## F14-NEW-01 (Medium) — `build_fish_pond` owned-field condition bypassed without a parcel record
`buildFishPond` animal-enterprises.ts:1133-1142 rejects only when a parcel record exists and is not owned. A field whose `parcelId` has no entry in `state.land.parcels` (legacy/opening states without parcel seams) passes the owned check, contradicting the tool description "owned, unoccupied field" (crop-animal-expansion.ts:477) and the prompt's stage-2 check.
- Fix: in `src/farmbench/engine/animal-enterprises.ts#buildFishPond`, treat missing parcel as not-owned for pond construction (or require explicit owned evidence): `if (parcel === undefined || parcel.tenure !== 'owned') → FIELD_NOT_OWNED + buy_land`, and name the legacy exception in the description if one is intended.
- Proposed positive regression: owned-parcel field builds pond, capital posts once, structure resale = capital.
- Proposed negative regression: leased parcel and no-parcel-record field both return FIELD_NOT_OWNED with state hash unchanged.

## F14-NEW-02 (Low) — prompt/lat doc drift for remediation map files
Prompt §1 and lat references name `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` as the current map; glob shows none exist directly under `lat.md/`. Auditors following the instruction hit missing files.
- Fix: either restore those files under `lat.md/` or update the prompt template + `lat.md/lat.md` index to name the files that actually carry readiness state (e.g. `validity-evidence.md`, `design-decisions.md`).
- Proposed positive regression: every §1-reading-list path in prompts 13/14/15 resolves on disk (glob check).
- Proposed negative regression: lat check fails on a deliberately dangling reading-list entry (desired fail-closed behaviour).

# Stage 5 — Settlement (pollination-contract timing)

**Intent.** Aligned flowering should pay the full fee (`lat.md/livestock.md#Apiary`).

**Source-verified [S].** `bees.ts:1455-1538` settles on night of `endDay`: `deliveredColonyIds` requires a seam field, a sensitive crop stand, flowering stage/GDD, `bloomOverlapDays > 0`, and live colony population/health. `feeFactor = (1-fallout.feeDockShare) × clamp(forageIndex, 0.4, 1) × coverage`; `settlementCents = feeCentsPerHive × fulfilledColonies × feeFactor` with safe-integer guard. Result records `settlementKind: 'delivery'`, `deliveryBasis` text and `settlementCents`.

**Runtime probe [R].** With all colonies delivered, clean forage and no fallout, `feeFactor = 1` → full per-hive fee; drought severity 0.8 cuts `forageScale` to 0.44.

**Findings.**
- **Low (F38-04) [S]** — the `deliveryBasis` string is in the contract result but not in `get_apiary_quality`. **Fix:** add to quality row.

**Resolved:** settlement fires and pays out on real bloom overlap — confirmed live.

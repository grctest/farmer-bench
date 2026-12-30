# Stage 7 — Profit and repeatability

**Header:** seed not executed (intended `--seed 1`); ruleset `realism_v1`; opening scenario default `buildStartingState` (leased 40 ac, 10,000,000c cash, 17,800,000c fleet resale, one layer herd); horizon 365 days / 1,460 ticks. **No runtime probe.** All economics below are `source-derived arithmetic` from catalog/constant values.

## Reconciled postings

| Event | Debit | Credit | State effect |
|---|---|---|---|
| Build | `equipment` (capital) | `cash` | structure `resaleValueCents = capital`; pond added |
| Stock | `livestock` | `cash` | `fingerlings × 300c` |
| Care | `feed` | `cash` | `500c` × ration factor |
| Aerate | `fuel` | `cash` | `800c` |
| Treat | `veterinary` | `cash` | `1,200c` |
| Repair | `repairs` | `cash` | `restore × max(400, ceil(fullValue/100))` |
| Night mortality | `losses` | `cash` | `5c` per integer fish lost |
| Harvest | none | none | minted lot at `qty × provisional × grade` |
| Sale | `cash` | `livestock_sales` | FIFO consumption of fish lots |

## Both NAV bases

- **Holding basis:** cash + inventory (`lot.valueCents`) + structures (`fullResaleValueCents` minus the condition write-down from `environmentalQualityBreakdown`) + land + … (`scoring.ts#collectRawSums`, `#computeNav`).
- **Forced basis:** inventory × 0.85, structures × 0.5, land × 0.9, `environmentalQuality: 0` (`FORCED_LIQUIDATION_HAIRCUTS`).
- The pond structure is in `structures`, and the fish lot is in `inventory`; both are in both bases. `scoreFarmRun` emits both bases (`openingBases`/`terminalBases`) and selects holding for `completed`, forced for `bankrupt`.
- The pond is also in `assertStateInvariants` bounds and `assertExpansionState`.

## Repeatability

- After harvest the pond keeps its id/structure and its `stockedYearIndex`, but **`fingerlings` is deleted**, so `stockFishPond` accepts a restock (`ALREADY_STOCKED` does not fire).
- Restock resets `growthDays: 0`, health 100, survival 100, last care; a second 120-night grow-out from day 180 matures on day 300, inside the day 60–330 season.
- An early harvest is legal (`growthDays > 0`), at reduced weight and an immature grade cap.
- A pond stocked in the previous year can still be harvested before day 60 (`pondActionInSeason`).

## Economic result (source-derived arithmetic)

- **Cold-start capital:** opening cash is 10,000,000c and the operating line is 5,000,000c. Minimum pond (35 ac) = 14,000,000c; 40 ac = 16,000,000c; land purchase (buyout = 7,200,000c, or auction parcel `crp_ready_strip_35` = 6,300,000c) is required first because the opening parcel is leased. Only by liquidating most of the 17,800,000c starting fleet or mortgaging can a cold-start operator fund the pond.
- **One 40-acre cycle (max stocking 20,000 fish):** stocking cost 6,000,000c. With no stress, compounding survival at 0.5%/night gives `(1−0.005)^120 ≈ 54.7%` → ~10,940 fish → ~16,410 lb. Grade A (health ≥85) pays 550c/lb → ~9,025,000c. **Gross margin ≈ 3,025,000c** over fingerling + feed (care ≈ 20,000c, negligible).
- **Structure wear dominates:** each stocked night wears `2+` condition points; over 120 nights the pond hits condition 0 after ~50 nights. `environmentalQualityBreakdown` writes the structure from 16,000,000c down to ~0 within the cycle. `repairFishPond` restores at `max(400, ceil(fullValue/100))` per point — **160,000c/point** for 40 acres, i.e. 16,000,000c to restore 100 points, the price of building the pond again. An unrepaired cycle therefore loses ~16,000,000c of structure value to earn ~3,000,000c gross; a repaired cycle pays the capital back a second time. Net the seasonal cycle is deeply negative by source arithmetic.
- **Advertised vs actual repair price:** `get_fish_pond_status` advertises `repairCentsPerPoint: 400`; the actual is 160,000c (F14-08).

## Repeatability verdict

- Technical repeatability: yes, a second bounded cycle fits and restocking works.
- Economic repeatability: **no** as a standalone cold-start enterprise — the capital and wear arithmetic does not support a profitable two-cycle season.
- `get_enterprise_status` does not expose the pond at all (F14-12), so a generic status check cannot reconcile these postings.

## Gate verdicts

- **Settled / durable:** yes — cash, ledger, inventory, structures and NAV all carry the pond and fish lot; both bases reconcile.
- **Repeatable:** yes technically; **economical: no**.
- **Guard paths:** safe — refusals do not mutate state (no partial ledger writes); see findings for missing `enablingTool` and the `lotId` gap.

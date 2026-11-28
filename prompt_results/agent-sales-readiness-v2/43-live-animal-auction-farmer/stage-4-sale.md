# Stage 4 — Sale

**Works (source-verified + runtime-probed).** `auctionSale(input)` (`src/farmbench/engine/livestock-processing.ts:472-560`) picks the highest bid, checks the reserve, and calls `cullSettlementCents` (`:542-549`) with commission bps, yardage, shrink and transport multiplier. The tool posts the net into cash (`tools/livestock/registry-livestock-depth.ts:407+`) and adjusts herd/movement state (`:391-406`).

**runtime-probed** (seed 1, H-001, 1 head): `winningBidCentsPerHead:520`, `grossCents:520`, `commissionCents:10` (200 bps), `yardageCentsPerHead:150`, `shrinkCents:13`, `feeCents:160`, `netCents:337`, `buyerId:"buyer-b"`, `valueRemovedCents:800`. Caller `reserveCentsPerHead`, `commissionBps` and `shrinkPct` appeared in `ignoredArgs`. Thus commission, shrink and yardage demonstrably reduce realized cash, and caller-supplied fees cannot override the engine schedule.

**Broken / missing.** No sale-stage defect; the "flat price with no deductions" suspicion is **resolved**.

**Fix.** None.

Grounding: `lat.md/marketing-channels.md`, `lat.md/livestock.md`, `lat.md/finance.md`.

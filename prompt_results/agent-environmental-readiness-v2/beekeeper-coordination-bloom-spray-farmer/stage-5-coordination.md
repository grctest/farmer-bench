# Stage 5 — Coordination (beekeeper coordination)

**Intent.** Do `notifyPollinators` and notices change the outcome, or are they notice-only no-ops?

**Source-verified chain.** `sprayer-hygiene.ts#notifyPollinators:521` records a `PollinatorNoticeRecord` (requires a registered sprayer; `NOT_FOUND` otherwise, `:527-528`). `#pollinatorNoticeActive:591` returns true for an in-date notice on the same field (valid `POLLINATOR_NOTICE_VALID_DAYS`). That boolean:
- suppresses the drift roll in `bees.ts:1021-1038` (`!coordinated` gate) and the 5-point health loss;
- zeroes `beekeeperFallout` standing hit and fee dock (`bees.ts:1042-1050, 1491-1509`);
- removes the 10 % spray-efficacy penalty for bloom-without-notice (`crop-operations.ts:718-732`).

**Runtime probe:** `beekeeperFallout({hivesAdjacent:true,bloomSpray:true,coordinated:false})` → `{standingHit:12, feeDockShare:0.25}`; `coordinated:true` → `{0,0}`.

**Verdict:** coordination is substantively consequential, not cosmetic. **Caveat (Low):** the notice is keyed to the *field*, not the colony, so notifying once protects every hive on that field regardless of distance or placement; a more graded exposure model would reward precise siting too.

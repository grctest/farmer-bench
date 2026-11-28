# Stage 5 — Coordination (beekeeper coordination / bloom spray)

**Intent.** `notifyPollinators` and notices should change the outcome, not be notice-only (`lat.md/compliance-trade.md`, `lat.md/community-welfare.md`).

**Source-verified [S].** `notifyPollinators` (`sprayer-hygiene.ts:521-551`) records an in-date notice; `pollinatorNoticeActive:591-606` is consulted in apiary tick (`bees.ts:990-992`) and settlement (`:1493`). `coordinated` suppresses `driftHealthLoss`/standing hit (`bees.ts:1021-1051`) and removes the `beekeeperFallout` fee dock (`:1505-1530`). Notice records also factor spray efficacy/timing elsewhere in the hygiene system.

**Runtime probe [R].** `beekeeperFallout` with `coordinated:true` = `{standingHit:0, feeDockShare:0}` vs uncoordinated `{12, 0.25}` — coordination changes standing and fee.

**Findings.**
- **Low (F36-04) [S]** — `notifyPollinators` returns `NOT_FOUND` unless a sprayer hygiene record exists (`sprayer-hygiene.ts:527-528`), and the prerequisite is not hinted by `get_bee_spray_status`. **Fix:** auto-register or surface the enabling hint.
- **Low (F36-05) [S]** — notice protection is keyed by `fieldId` only (`pollinatorNoticeActive:591-606`), so every hive at a field is equally protected regardless of placement/distance. **Fix:** grade protection by drift geometry.

**Resolved (verified):** notifications are consequential (drift, health, fee, standing, efficacy) — the "notice-only no-op" concern no longer reproduces.

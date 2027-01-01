# Prompt: The elevator buyer ranking farmer

Audit for `prompts/sales-prompts/33-elevator-buyer-ranking-farmer.md`. Re-derived from current source on 2026-12-29 with fixed-seed (`seed: '1'`) dispatcher probes.

## Verdict (after implementation, 2026-12-31)

**Ranked buyer proceeds are now real and enforced.** All findings F1–F11 are implemented and verified (or already resolved in the current tree): the ranked buyer quote — market price plus buyer premium and catalog/standing basis — is the settlement price authority and is no longer clipped to the lot's harvest book value; the ranked queue is the same unified receiving queue the haul/settlement path charges; competitor elevator occupancy varies per calendar day; caller pricing keys are rejected on `sell_spot`, `get_elevator_matrix` and `settle_elevator`; every ranked buyer carries an engine basis from the catalog; the default observation exposes a compact `buyerRanking` slice pointing at `get_elevator_matrix`; and a scripted sales-mechanic scenario exercises rank → settle in CI. Fresh evidence: `run/probe-regression-fixed.out.json` (500 bu, book 100,000c → paid 236,500c at 473c/bu) and `tests/unit/agent-sales-readiness-v2-buyer-ranking.test.ts`. See `findings-and-fixes.md#implementation-status-2026-12-31` for the per-finding table and stale golden notes.

## Original audit verdict (2026-12-29, kept for the audit record)

**Broken at the price-realization seam (high severity).** The buyer-ranking surface is live and genuinely net-revenue ordered — `get_elevator_matrix` exposes ranked offers, `rankHaulDestinations` calls `elevatorBuyerAlternatives`, `haul_load` carries the chosen buyer onto the received lot, and `settle_elevator` routes to that buyer and posts real cash. But the ranked buyer's premium/basis is **clipped to the lot's pre-sale book value** inside `settledLotPriceCents`, so realized cash does not match the quoted net revenue. A 500 bu probe ranked `direct_csa` at 278,280c (premium 101c/bu) yet paid 249,500c (500c/bu = book value, while reporting `realizedPriceCentsPerBu: 531`). A low-book lot (200c/bu) ranked at 531c/bu and paid 200c/bu. Competitor occupancy is also static catalog data: `createCompetitorSystem` advances rival NAV/cash only, never occupancy, and occupancy never moves the quoted basis or price.

- Technical support: 5/5 named anchors resolve with live caller chains (`elevatorBuyerAlternatives` via `rankHaulDestinations`); 1 published helper (`selectElevatorBuyer`) has no live caller.
- Economic result: settlement posts real cash and reputation (50→52), but the ranking premium does not reach cash and holding NAV delta is 0. Ranking is **partly cosmetic** on the upside.
- Fixed-seed loop: ranking → booking → haul (freight 2,220c) → receipt (`buyerId: direct_csa`) → `settle_elevator` (+249,500c) runtime-probed.

## Evidence summary

| Check | Result |
|---|---|
| `get_elevator_matrix` reachable, net-revenue ordered | `OK`; `sortedByNet: true`; buyers differ by premium/basis/freight/queue, same headline price |
| `elevatorBuyerAlternatives` live caller | `logistics.ts:570` (`rankHaulDestinations`); `selectElevatorBuyer` zero live callers |
| Caller basis in `settle_elevator` | Rejected (`ignoredArgs: ['priceCentsPerBu','basisCentsPerBu','premiumCentsPerBu']`); cash unchanged |
| Caller basis in `sell_spot` | **Silently ignored** (`OK`, no `CALLER_PRICING_IGNORED`) for `basisCentsPerBu`/`priceCentsPerBu` |
| Competitor day advance / rivals at 100% | **No change** to npc queue (4,000 bu) or any net revenue |
| Rivals idle (0%) | npc 0; still no net-revenue change under 5,000 bu queue; spot remaining capacity 1,000→5,000 |
| Occupancy when queue > 5,000 | Changes coop queue 6.486h vs 0, net 204,536 vs 233,723 |
| Ranked queue vs actual haul queue | coop ranked 6.486h / 29,187c idle vs hauled 7h / 31,500c (2,313c mismatch) |
| Realized buyer | Receipt `buyerId: direct_csa`; `settle_elevator` dest `direct_csa`; paid = book value, not 531 quote |
| Low-book lot (200c/bu) | Paid 200c/bu (99,800c) while `realizedPriceCentsPerBu: 531` |
| NAV / reputation | `navDeltaCents: 0`; buyer reputation 50→52 |
| Full 365-day tick | Not run (~40 min at ~1.6 s/tick); loop runtime-probed, season claims source-verified |

## Report contents

- [verification.md](verification.md) — anchor resolution and evidence classes
- [probe-evidence.md](probe-evidence.md) — probe scripts, outputs and key values
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes
- [01-orientation.md](01-orientation.md) — observation/market reads before a sale
- [02-alternatives.md](02-alternatives.md) — `elevatorBuyerAlternatives` caller and ordering
- [03-basis-rejection.md](03-basis-rejection.md) — caller basis vs engine quote
- [04-competitor-occupancy.md](04-competitor-occupancy.md) — competitor system and occupancy
- [05-queue-interaction.md](05-queue-interaction.md) — queue throughput in the ranking
- [06-rank-tool.md](06-rank-tool.md) — `rankHaulDestinations` / `get_elevator_matrix`
- [07-realized-buyer.md](07-realized-buyer.md) — which buyer receives grain and pays
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — cash, NAV and standing settlement

## Method

- Evidence classes: `runtime-probed` where a claim is tied to `run/probe-*.out.json`; `source-verified` for caller chains and doc/code claims.
- Probes drive the public dispatcher (`createSession` / `invokeTool`) with `seed: '1'`, `spatial: { gridEnabled: false, zonesEnabled: false }`, a clock at day 200 (evening for the matrix, afternoon day 201 for the booking/haul), and injected corn lots to exercise the loop without a full harvest.
- A full 1,460-tick season was not ticked; seasonal effects are source-verified only.
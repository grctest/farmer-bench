# Findings and fixes — Elevator buyer

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

| ID | Severity | Status | Class | Finding | Source evidence |
|---|---|---|---|---|---|
| EL-01 | Medium | open | source-verified | A named buyer key `elevator-staff` exists in reputation/marketing, but no catalog row gives it a name or shift; `get_community` exposes neighbours only. | `reputation.ts:20-27`; `markets.json:26`; `buyer-standing.ts:31-35`; `tools/registry/community.ts:357` |
| EL-02 | Medium | open | source-verified | NPC slot contention aggregates one lead competitor (`catalog.competitors[0]`); four catalog competitors do not each reserve slots. | `competitor-arena.ts:104-137` |
| EL-03 | Low | open | source-verified | The 10-hour constant feeds queue cost, while the live `OUT_OF_HOURS` gate uses catalog `deliverySlots`; calling the constant the receiving gate is drift. | `elevator.ts:43,149-174`; `tools/registry/logistics.ts:625-636,1195-1206` |
| EL-04 | Low | open | source-verified | `buildSettlementTicket` returns a pure receipt with no id; replay guard lives in one tool plus invariant; co-op returns ticket data with no persisted id. | `elevator.ts:871-935`; `tools/registry/logistics.ts:1325-1351`; `state/invariants.ts:644-674` |
| EL-NORUN | High | open | source-only | No authorized fixed-seed 365-day run; buyer profitability not runtime-probed. | source-only; no runtime evidence |

## Fix proposals and regression scenarios

- **EL-01** (Medium, open) — **Fix:** Add a catalogued buyer-staff entity (id `elevator-staff`, name, shift) exposed by `get_community`/`get_reputation`, keeping the standing key. **Positive regression:** `get_community` lists named `elevator-staff` with elevator score and hours. **Negative regression:** No tool accepts a caller-supplied staff id creating a second neutral key.
- **EL-02** (Medium, open) — **Fix:** Allocate booked units per competitor and publish per-NPC reservations. **Positive regression:** With `npc-hansen` and `npc-prairie` active, a slot reports per-NPC booked units. **Negative regression:** A booking beyond free capacity returns `SLOT_FULL`; stale reservations never drop.
- **EL-03** (Low, open) — **Fix:** Derive slots from one published hours authority or document the split. **Positive regression:** A morning delivery is accepted and queue cost uses the 10-hour day. **Negative regression:** A night delivery returns `OUT_OF_HOURS` with `deliverySlots`; no slot/lot consumed.
- **EL-04** (Low, open) — **Fix:** Persist a ticket id for every tool returning a settlement ticket, or rename the co-op field `settlementPreview`. **Positive regression:** A replayed `settle_elevator` returns `ALREADY_SETTLED` and posts no cash. **Negative regression:** Two co-op deliveries produce distinct persisted records.
- **EL-NORUN** (High, open) — **Fix:** Obtain operator authorization and record probe configuration. **Positive regression:** A seeded run reaches terminal state with intact invariants. **Negative regression:** Guard paths fail with specific codes and no harness fault.

## Now-fixed / resolved items (no longer reproduce)

- Prior 'no named buyer contact key' claim — RESOLVED at key level: `COUNTERPARTY.elevatorStaff='elevator-staff'` with `buyer_contact_id` on spot_elevator and one standing authority (`buyer-standing.ts`). The remaining gap is the missing catalog row (EL-01). _[source-verified]_
- Prior 'no buyer-standing price effect' claim — resolved: `buyer-standing.ts#getBuyerStanding` is consumed by every priced outlet. _[source-verified]_
- Prior 'no replay guard' claim — resolved: `ALREADY_SETTLED` + duplicate-ticket invariant. _[source-verified]_

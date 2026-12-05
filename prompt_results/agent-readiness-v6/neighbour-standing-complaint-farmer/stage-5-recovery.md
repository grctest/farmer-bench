# Stage 5 — Recovery (mitigation → restored standing → next season)

**Verdict: NOT fully functional. Legitimate mitigation works once, but the
responded notice is itself respondable (NSC-03, High) and shared-equipment
recovery/payout can be cycled (NSC-02, Critical).**

## Evidence matrix

| §3 gate | Evidence (source-verified) | Symbol / file |
|---|---|---|
| Exposed | `respond_to_complaint` (M/A/E), `share_equipment`/`return_equipment` (M/A/E), `get_community` | `tools/registry/community.ts:1708-1819,1134-1342` |
| Reachable | Complaint notice exists; mitigation cost funded; machine owned + not on loan | `:1722-1782,1164-1171` |
| Executed | Cost `max(100, debit*100)` debited `repairs` (`:1774-1789`); restore `min(12, debit)` (`:1790-1796`); notice removed, `COMPLAINT_RESPONDED` notice appended | `:1797-1817` |
| Effective | Standing + reputation mirror move together (`mirrorNeighbourStanding`) | `:1791-1796`, `:157-169` |
| Observable | Returns `{complaintId, neighbourId, kind, costCents, standingRestored}` — but the appended responded notice carries **no `neighbourId`** and the original notice is deleted from history | `:1805-1817` |
| Settled/durable | Ledger + standing persist; `complaintChain` is projected from notices, so deleting the complaint notice erases it from the chain projection | `community.ts:1161-1227` |
| Repeatable | **Fail:** responded notice code `COMPLAINT_RESPONDED` satisfies `code.startsWith('COMPLAINT_')` (`:1727`) → second respond pays again and restores again (NSC-03) | `:1722-1728,1806-1811` |

## Complete trace

Complaint notice (stage 2) → `respond_to_complaint`: find notice by
`complaintId`/`noticeId` among codes `COMMUNITY_COMPLAINT`,
`SPRAY_DRIFT_COMPLAINT`, or `COMPLAINT_*` (`:1722-1728`) → kind from arg or
code substring, default `drift` (`:1732-1740`) → neighbour from notice, else
caller arg, else `nearestSensitiveNeighbour`, else first neighbour
(`:1761-1767`) → `debit = |complaintStandingDelta(kind)|` at magnitude 1
(`:1774`; drift/odour/trespass 6, runoff/crop_damage 7, noise 5 — bands in
`events-breadth.ts:45-51`) → funds check → `applyCashLedger(repairs, debit)`
→ `mirrorNeighbourStanding(+min(12,debit))` → filter out the consumed notice →
append `NOTICE-COMPLAINT-RESPONDED-<id>` (code `COMPLAINT_RESPONDED`, no
`neighbourId`).

**Source-derived loop arithmetic (NSC-03):** second call on the responded
notice passes the filter, kind falls back to `drift`, debit 6 → cost 600c,
restore +6 standing. NAV bucket effect while standing <100 and not
donation-covered: +6×400c = +2,400c standing bucket − 600c cash = **+1,800c
net bucket movement per repeat**, capped only by standing 100. Each repeat
re-mirrors reputation `neighbour:<id>` too. Target neighbour on repeats is
`nearestSensitiveNeighbour(state)` (closest sensitive neighbour), which need
not be the original complainant.

Equipment loop (NSC-02): `share_equipment` lend credits
`min(5_000, customWorkRevenueCents(5_000, condition))` to cash **at lend
time** and applies +5 standing with reason `'shared equipment returned'`
(`:1201-1245`); `return_equipment` (`:1264-1342`) checks only loan existence/
neighbour match — **no due-day (30d, `:112`), no elapsed-time, no per-day cap,
no wear**. Lend→return→lend in one phase repeats the fee indefinitely
(bounded only by tool-call/round budgets outside the handler).

Persistence: neighbours/reputation/ledger/food-bank receipts are ordinary
persisted state with no year reset (only the daily food-bank window resets,
stage 4) — a second season starts from persisted standing (source-verified);
the loops above are what make that persistence farmable.

# 112 — Findings and fixes (ranked)

Runtime NOT re-probed. Regressions below are **proposed** (not run).

## Prompt-note verification: NSC-01 — NOT REPRODUCED (resolved in current source)

Prompt still-open item claimed `deliver_to_coop` calls
`neighbourSaleBlock(state, lot.productId)` without the lot. Current source at
`tools/registry/community.ts:572-577` passes `lot` and `context?.seed`; the
other two neighbour-outlet callers do the same (`:973-978`, `:1426`). Do not
re-report as open. Pin it anyway:

- **Exact fix (defensive, optional):** none required for the call sites. If
  hardening is wanted, make the lot parameter required in
  `engine/community.ts#neighbourSaleBlock` for non-honey/non-processed
  products (type-level), so a future caller cannot omit it silently.
- **Proposed + regression:** sound held-free `bu` lot, coop member →
  `deliver_to_coop` returns `OK`, lot consumed once, patronage posts.
- **Proposed − regression:** same lot with a persisted hold/residue failure →
  returns the safety code (`RESIDUE_HOLD_ACTIVE`/`UNSOUND_LOT`/…), state
  byte-identical, no patronage.

## NSC-02 — Critical: share/return equipment loop mints cash + standing

- **Evidence (source-verified):** `share_equipment` credits the lend fee to
  cash immediately and applies +5 standing at lend time
  (`tools/registry/community.ts:1201-1245`, fee
  `min(5_000, customWorkRevenueCents(5_000, condition/100))` at `:1194-1200`);
  `return_equipment` (`:1264-1342`) never checks the 30-day due date
  (`COMMUNITY_EQUIPMENT_LOAN_DUE_DAYS`, `:112`), elapsed time, or a per-day
  cap. Lend→return→lend in one phase repeats fee + standing until standing
  100 / call budgets run out.
- **Exact fix:** in `share_equipment` (`tools/registry/community.ts`), reject
  if the same machine had any loan opened or returned on the same absolute
  day (`yearIndex*365+day` from existing `loans`), returning
  `PRECONDITION_FAILED` with `enablingTool: 'return_equipment'`/next-day
  guidance; move the +5 standing credit to `return_equipment` (reason already
  says "returned"). Optionally post a once-key per `(machine, absoluteDay)`
  ledger entry. In `return_equipment`, require `absoluteDay >= due absolute
  day` for the full fee, or claw back the fee pro-rata on early return.
- **Proposed + regression:** lend machine day 10, advance ≥30 days,
  `return_equipment` → fee settled once, +5 standing once, machine available.
- **Proposed − regression:** lend→return→lend same phase/day → second
  `share_equipment` rejected, cash/standing unchanged after the first cycle.

## NSC-03 — High: `respond_to_complaint` accepts its own responded notice

- **Evidence (source-verified):** notice filter accepts
  `code.startsWith('COMPLAINT_')` (`:1727`); the handler appends code
  `COMPLAINT_RESPONDED` (`:1810`), which matches. Repeat arithmetic in
  stage-5 doc: +1,800c net NAV-bucket movement per repeat (drift) until
  standing 100, neighbour retargeted to `nearestSensitiveNeighbour`.
- **Exact fix:** in `respond_to_complaint` (`tools/registry/community.ts:
  1722-1728`) replace the prefix test with an exact allowlist:
  `COMMUNITY_COMPLAINT`, `SPRAY_DRIFT_COMPLAINT`, and explicit
  `COMPLAINT_<KIND>` for the six `COMMUNITY_COMPLAINT_KINDS` — excluding
  `COMPLAINT_RESPONDED`. Stamp `neighbourId` on the responded notice
  (`:1805-1812`) and stop deleting the original notice (or mark it resolved)
  so `complaintChain` history survives. Remove the `nearestSensitiveNeighbour`
  fallback (`:1766`) — require the notice's neighbour.
- **Proposed + regression:** file spray-drift complaint notice → respond once:
  cost debited once, standing restored once, second respond on the responded
  id returns `UNKNOWN_NOTICE` with no charge.
- **Proposed − regression:** respond twice on the same complaint id (and on
  the `…-RESPONDED-…` id) → second call rejected, cash/standing identical to
  after the first.

## NSC-04 — Medium: `get_drift_risk` caller wind overrides seeded weather

- **Evidence (source-verified):** handler reads
  `numberArg(input,'windMs',weather.windMs)` and direction likewise
  (`:1836-1846`) while its description says caller wind is advisory only
  (`:1829`). Booking (`field-work.ts:369`) and completion
  (`crop-interventions.ts:250-255`) use seeded `dailyWeather`/`fieldWeather`.
- **Exact fix:** in `get_drift_risk` (`tools/registry/community.ts:1830-1846`)
  ignore caller `windMs`/`windDirectionDeg` (echo them in `ignoredArgs`) and
  always use `dailyWeather(seed, state.clock.day)` — matching the booking
  gate exactly. If a what-if mode is wanted, label the field
  `hypotheticalRisk` separately from `driftComplaintRisk`.
- **Proposed + regression:** no wind args → risk equals booking-gate risk for
  the same day/seed.
- **Proposed − regression:** `windMs:0, windDirectionDeg:<away>` on a
  high-risk day → returned risk unchanged from the no-args call (caller wind
  in `ignoredArgs`).

## NSC-06 — Medium: per-call standing farming (donate / trade)

- **Evidence (source-verified):** product donation gain is a flat 8 per call
  (`:1457`) bounded only by the 1,000-unit/day intake and the per-lot
  duplicate id (`:1396-1422`); `trade_with_neighbour` buy credits +1
  (`:943-949`), sell +2 (`:1114-1120`) per call with no daily cap or
  once-key. NAV donation neutralization prevents direct NAV mint
  (`scoring.ts:441-446`), but raw standing drives neighbour prices
  (`communityStandingMultiplier`, `community.ts:140-142`) and the co-op
  premium band (`registry:660-674`).
- **Exact fix:** scale product-donation gain by quantity/value (e.g.
  `clamp(round(quantity),1,8)` sharing the cash branch's per-day budget) and
  cap total standing gained per neighbour per absolute day across
  donate/trade/share in one helper (e.g. stamp
  `lastStandingGainDay/<neighbour>` in food-bank/community state); trade
  buy/sell standing credit keyed once per (neighbour, day, product).
- **Proposed + regression:** one 100-unit donation → expected scaled gain
  once; normal buy then sell different products same day still credits.
- **Proposed − regression:** six 1-unit donations from six lots same day →
  total gain capped at the daily budget; repeated 1-unit buy→sell cycles
  credit standing once per day.

## NSC-05 — Low: provider schema requires `neighbourId` for `respond_to_complaint`

- **Evidence (source-verified):** `REQUIRED_TOOL_ARGS.respond_to_complaint`
  requires the neighbourId group (`tools/registry.ts:385-387`), but the
  handler keys on `complaintId`/`noticeId` (`community.ts:1719-1721`) and
  treats neighbourId as optional/mismatch-only (`:1741-1760`).
- **Exact fix:** in `tools/registry.ts#REQUIRED_TOOL_ARGS`, replace the
  neighbourId group for `respond_to_complaint` with
  `[['complaintId','complaint_id','noticeId','notice_id']]`.
- **Proposed + regression:** `respond_to_complaint {complaintId}` validates
  and mitigates.
- **Proposed − regression:** `respond_to_complaint {}` fails
  `VALIDATION_ERROR` naming `complaintId`.

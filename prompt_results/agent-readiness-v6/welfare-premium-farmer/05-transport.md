# Stage 5 — Transport

Goal: every outlet's transport condition/hours, shrink, mortality, welfare
violation and price effect are verified — and caller values that are ignored
are actually ignored.

Seed / ruleset / opening / horizon as in the README (seed 1 intended,
`realism_v1`, layer herd `H-001`, 365 days). No runtime probe.

## Evidence matrix

| # | Outlet | Condition / hours used | Price / welfare effect | Evidence | Class |
|---|---|---|---|---|---|
| 5.1 | `manage_livestock action=sell` | **caller**: `transport`/`transportCondition`, `transportHours`/`hours` (default `standard`/4) | `transportWelfare` payout multiplier (careful ×1.02; poor ×0.9), shrink folded in, mortality head removed, `recordWelfareViolation` when violation | `registry-livestock.ts:2920-2990` | source-verified |
| 5.2 | `manage_livestock action=auction` | **caller**: `transport`/`transportCondition`, `transportHours`/`hours` | `auctionSale` receives `transportPayoutMultiplier`; mortality not removed separately (auction ladder × transport) | `registry-livestock-depth.ts:340-430` | source-verified |
| 5.3 | `manage_livestock action=processor_delivery` | **engine**: `TRANSPORT_HOURS_TO_PROCESSOR = 4`; condition from caller (`standard`/`careful`/`poor`), hours not caller-controllable | `processorTransportSettlement` → welfare floor + payout multiplier; rejects `poor` (score 40 < 50) | `registry-livestock-depth.ts:705-780`; `livestock-processing.ts:88`, `:1160-1195` | source-verified |
| 5.4 | `send_to_processing` | **engine**: `TRANSPORT_HOURS_TO_PROCESSOR = 4`; condition from caller; `hours`/`transportHours` echoed as ignored | `processorTransportSettlement` once; `processorStanding.priceMultiplier`, certification premium afterwards | `registry/markets.ts:2265-2335` | source-verified |
| 5.5 | `cull_livestock` | **engine-ish**: always `standard` / 4 h; all caller transport args echoed as ignored | `transportWelfare` multiplier only on `payoutCents`; **no** `welfarePremiumMultiplier` or procedure multiplier | `registry/animal-care.ts:1070-1100`, `:1145-1160` | source-verified |
| 5.6 | `process_livestock` (carcass minting) | n/a (no transport; produces an inventory lot) | grade/welfare stamped into `processingQuality`; sale applies `welfarePremiumMultiplier` later | `registry/animal-care.ts:1171-1550` | source-verified |
| 5.7 | `transportWelfare` base scores: careful 100, standard 75, poor 40; journey penalty 2.5/h beyond 4 h | shrink = (100−score)·0.12 + max(0,h−8)·0.4; mortality banded; violation when score < 30 or poor & hours > 8 | `livestock-welfare.ts:328-374` | source-verified |
| 5.8 | Mortality removed from herd on live sale (`removeHeadAndValue(..., {status:'dead'})`) and counted in `netHeadRemoved` | `registry-livestock.ts:2970-2995` | source-verified |
| 5.9 | `transport`/`hours` are not in `IGNORED` lists for live sale or auction — they are honoured | `registry-livestock.ts`, `registry-livestock-depth.ts` | source-verified |

## End-to-end trace (live sale)

1. **Exposed** — `manage_livestock` order 81, phase `M/A/E`, available with a
   livestock domain; generated schema admits `transport`, `transportCondition`,
   `transportHours`, `hours` (from the JSON key table + common keys).
2. **Reachable** — state-derived cull price via `cullQuoteForHerd`; caller
   `priceCentsPerHead` / `priceCentsPerKg` ignored; head validated as a safe
   integer ≤ herd head.
3. **Executed** — `liveHeadSaleGateBlock` → `transportWelfare` →
   `removeHeadAndValue` → `appendHerdMovement` → `livestockSaleBookValueEntries`
   → `postLedgerEntry` (cash).
4. **Effective** — `netRevenueCents = (revenue − commission) ×
   transport.payoutMultiplier`; `mortalityHead` removed as dead head; a
   violation stamps `recordWelfareViolation`.
5. **Observable** — response includes `transportCondition`, `transportHours`,
   `transportScore`, `transportShrinkPct`, `transportMortalityHead`,
   `welfareDelta`, `welfareViolation`.
6. **Settled/durable** — cash posted once, book value removed and posted to
   the sale loss/gain legs; head and movement persisted.
7. **Repeatable** — `livestockSaleGate` re-runs on each retry; standstill,
   quarantine, withdrawal, certificate gates apply before transport.

## Notes / defects

- **WP-10 (Medium)** — live sale and auction take the caller's word for
  `transportCondition` and `transportHours`. A caller can always declare
  `careful` + 4 h for ×1.02 with zero shrink/mortality, and thereby avoid the
  `recordWelfareViolation` banner. The processor outlets hard-code 4 h, so the
  two families disagree. See findings.
- **WP-12 (Low)** — `processor_delivery` ignores caller `transportHours` /
  `hours` but does not echo them in `ignoredArgs` (unlike `send_to_processing`).
- `cull_livestock` is the only outlet that also drops the welfare multiplier;
  see WP-14.

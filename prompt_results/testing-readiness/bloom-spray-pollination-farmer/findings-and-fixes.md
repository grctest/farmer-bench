# Findings and fixes — bloom-spray pollination farmer

Severity-ranked from **current** source plus a provider-free constant probe (re-audit 2026-11-28). Every fix is prose only. Evidence labels: **source-verified** = direct read of the cited current symbol; **runtime-probed** = provider-free `bun` evaluation of a current export; **committed-artifact** = committed JSON/fixture/manifest (none relied on here).

## Ranked summary

| ID | Severity | Status | Evidence | Finding |
|---|---|---|---|---|
| BS-1 | **Medium** | open (re-confirmed) | source-verified | Bloom-spray breach is derived only when colonies were delivered (`bees.ts:1487-1504`); a zero-delivery spray escapes the breach annotation even though it forfeits the delivery premium |
| BS-2 | **Low / doc** | open (re-confirmed) | source-verified + runtime-probed constant | `contractBloomSpray` alone does not "record a breach and change the payable fee" — it returns evidence; fee changes live in `bees.ts`, a distinction the prompt collapses |

No Critical/High findings: the full premium is unattainable without delivery (25% cap, probed), pollination yield requires real hives, humid honey is downgraded, and settlement recomputes from state.

**Now-resolved / corrected items:** none. The prior evidence-labelling caveat for `POLLINATION_BOOKING_FEE_SHARE` is closed this pass by a runtime probe confirming `0.25`; BS-2 is retained as a wording fix only.

---

## Medium

### BS-1 — Breach annotation coupled to delivery (source-verified)

**Where:** `src/farmbench/engine/bees.ts:1487-1504` (delivery-derived `targetFieldId` gates `contractBloomSpray`) versus `apiary-gates.ts:127-158`.

**Observed:** the helper correctly detects an in-window `complete` spray order, but `bees.ts:1494-1497` calls it only when `targetFieldId` came from **delivered** colonies. With zero deliveries, `sprayEvidence` is forced to `{bloomSpray:false}` and `beekeeperFeeDockShare: 0`. The 25% booking fallback still blocks a full premium, so the economic outcome is correct; the breach record is not.

**Fix:** (1) bind the contract to its target field in persisted state and derive spray evidence from that field independently of `fulfilledColonies`; (2) publish `bloomSpray`/`sprayOrderId` on booking settlements; (3) keep the delivery fee factor unchanged; (4) add a regression: spray + zero deliveries → `booking`, 25%, `bloomSpray:true`.

## Low / documentation

### BS-2 — Single-helper expectation vs. split implementation (source-verified + runtime-probed)
`contractBloomSpray` returns evidence only; `beekeeperFallout`/`feeFactor` in `bees.ts:1505-1524` apply the dock and `state/invariants-livestock.ts:575` re-derives the settlement (with `POLLINATION_BOOKING_FEE_SHARE = 0.25` probed). Fix the prompt/`lat.md` cross-reference to cite the settlement path too.

## Verified as guarded

- **Booking fee share:** `apiary-booking-fee.ts:2 = 0.25` runtime-probed, used at `bees.ts:1531-1535`, invariant-checked.
- **Pollination factor:** `bees.ts:574-599` + `effectiveHives:667`, no contract flag.
- **Honey storage grade:** `apiary-quality.ts:270-350`, worst-of grade with multipliers 1/0.9/0.72/0.4.
- **Settlement truth:** `bees.ts:1520-1565`, `market-sale-paths.ts:205`; caller grade/price keys not authoritative.
- **Label context:** `lat.md/compliance-trade.md#Application label checks` and `tools/work-order-label-checks.ts` block/price unsafe applications independently.

## Suggested verification after any future fix

Seed-1 tool probe: sign a contract, apply an in-window spray work order, deliver no colonies, settle, and assert `booking` + 25% payable + a persisted bloom-spray breach. Store probe: advance honey storage at high humidity and assert grade ≤ B with reduced `priceMultiplier`.

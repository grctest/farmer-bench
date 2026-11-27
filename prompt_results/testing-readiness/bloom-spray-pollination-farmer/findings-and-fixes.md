# Findings and fixes — bloom-spray pollination farmer

Severity-ranked from current source plus provider-free pure-helper probes. Every fix is **prose only**; no source, rules, golden files, fixtures or `lat.md` were changed. Probe results are labelled; all other claims are **source-verified**.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| BS-1 | **Medium** | source-verified + probed helper | Bloom-spray breach is derived only when colonies were delivered; the persona's zero-delivery spray escapes the `sprayOrderId`/breach annotation even though it forfeits the delivery premium |
| BS-2 | **Low / doc** | source-verified | `contractBloomSpray` alone does not "record a breach and change the payable fee" — it returns evidence; fallout/fee changes live in `bees.ts`, a distinction the prompt collapses |

No Critical/High findings: the full premium is unattainable without delivery (25% cap), pollination yield requires real hives, humid honey is downgraded, and settlement recomputes from state.

---

## Medium

### BS-1 — Breach annotation coupled to delivery (source-verified + runtime-probed helper)

**Where:** `src/farmbench/engine/bees.ts:1487-1504` (delivery-derived `targetFieldId` gates `contractBloomSpray`) versus `src/farmbench/engine/apiary-gates.ts:127-158` (the helper itself).

**Observed:** the helper correctly detects an in-window `complete` spray order (runtime probe: `{bloomSpray:true, sprayOrderId:'WO-1'}`), but `bees.ts:1494-1497` calls it only when `targetFieldId` was derived from **delivered** colonies. With zero deliveries, `sprayEvidence` is forced to `{bloomSpray:false}` and the contract records `beekeeperFeeDockShare: 0` (`:1563-1565`). The 25% booking fallback still blocks a full premium, so the economic outcome is correct; the breach record is not.

**Proposed fix (prose):**
1. Bind the contract to its target field in persisted contract state and derive spray evidence from that field independently of `fulfilledColonies`.
2. Publish `bloomSpray`/`sprayOrderId` on booking settlements as well as delivery settlements.
3. Keep the delivery fee factor unchanged so no double penalty is applied.
4. Add a regression: spray + zero deliveries → `settlementKind:'booking'`, `settlementCents = 25%`, `bloomSpray:true`.

---

## Low / documentation

### BS-2 — Single-helper expectation vs. split implementation (source-verified)
`contractBloomSpray` returns evidence only; `beekeeperFallout` and `feeFactor` in `bees.ts:1505-1524` apply the fee dock, and `state/invariants-livestock.ts:575` re-derives the settled amount. Fix the prompt wording (or the `lat.md` cross-reference) to cite the settlement path too, so an auditor does not expect the gate helper to post cash.

## What was verified as guarded

- **Booking fee share:** `apiary-booking-fee.ts:2` = `0.25` (runtime-probed), used at `bees.ts:1531-1535` and invariant-checked at `invariants-livestock.ts:575`.
- **Pollination factor:** `bees.ts:574-599` + `effectiveHives:667`; no contract flag, live colonies only.
- **Honey storage grade:** `apiary-quality.ts:270-350`; worst-of suitability/intrinsic grade, multipliers 1/0.9/0.72/0.4.
- **Settlement truth:** `bees.ts:1520-1565`, `market-sale-paths.ts:205`, sale-handler call sites; caller grade/price keys are not authoritative.
- **Label context:** `lat.md/compliance-trade.md#Application label checks` and `tools/work-order-label-checks.ts` block/price unsafe applications independently of pollination.

## Suggested verification after any future fix

- Seed-1 tool probe: sign a pollination contract, apply an in-window spray work order, deliver no colonies, settle, and assert `booking` kind + 25% payable + a persisted bloom-spray breach field.
- Store probe: advance honey storage at high ambient humidity for several days and assert `apiaryStorageQuality` returns ≤ grade B with a reduced `priceMultiplier`.

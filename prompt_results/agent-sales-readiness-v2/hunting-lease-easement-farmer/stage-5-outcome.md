# Stage 5 — Outcome (cash, NAV, double-pay, forged rates, fixed seed)

**Question:** does a fixed-seed year show real cash and NAV with no double-pay and forged per-acre rates ignored?

## What the design promises

`lat.md/scoring.md#NAV and outcomes`: NAV is the single source of truth and always carries a holding and a forced-liquidation mark. `lat.md/finance.md#Ledger`: every balance scoring reads is a projection of posted ledger entries. `lat.md/design-decisions.md#Determinism first`: a fixed seed replays bit-identically.

## What works

- **Real cash and NAV, no NAV double count.** Fixed-seed probe (seed `1`, 39.99-acre easement on F-001): `cashDelta = navDelta = 259,935` cents, while `landEnterpriseReceivable` is also 259,935. The memo bucket moves with the payment but is excluded from `total`, so NAV moves exactly once. That is by construction: `src/farmbench/engine/scoring.ts#assembleNav` computes `landEnterpriseReceivable` (line 947) but does not add it to `total` (949-971), and `#navAssetTotalCents` (1379-1401) omits it. `src/farmbench/tools/registry/observability.ts#memoOnlyNavLines` (1428-1434) explicitly labels it `memoOnly` with the reason "annual land-enterprise payment is already in cash", and `#reconcileNavBreakdown` (1424-1447) therefore reconciles.
- **Forged per-acre rates do not reach settlement.** The handler reads only `fieldId`, `kind` and `acres`; `benchmarkRevenueCentsPerAcre`, `feeCentsPerUnit` and `cancelFeeCents` cannot change the payment. Probe: 10 hunting-lease acres with forged rates still paid exactly 25,000 cents into `other_income`.
- **Hunting-lease cash is honest by design.** It credits `other_income` and does not remove cropping (`restrictsCropping: false`), so it cannot corrupt field state.

## What is broken or missing

1. **The advertised schema is not the callable schema.** A native caller sees `enroll_land_enterprise` without `kind`, `terminate_land_enterprise` and `honour_land_enterprise_duty` without `enrollmentId`, and no `required` list. The advertised-only call returns `UNKNOWN_PRODUCT` (`kind: ''`). The call only works with hidden keys that validation happens to tolerate.
2. **Forged-rate keys are silently ignored, not echoed.** The schema advertises price/fee arguments and the handler neither reads nor reports them; no `ignoredArgs` appears in the response. An agent cannot tell whether its rate was used.
3. **Double use across systems is possible.** CRP rent (`crpRentalNight`) can stack with an easement payment; an energy conversion can stack with an easement; a standing crop or existing pasture can be harvested/grazed while the easement pays. Each pair pays twice for one acre (details in stage 2 and stage 3).
4. **No committed fixed-seed full-year evidence exists for this lens.** `docs/reference/scripted-year-baseline.json` is the only committed 365-day anchor and its scripted driver never calls a land-enterprise tool. The v6 persona lane `v6-land-enterprise-enrollment-farmer` (`src/farmbench/runner/lifecycle-drivers-environmental.ts`, 1690-1707) is one day, not committed to the reference artifact, and its control arm calls `enroll_land_enterprise` with `acres: 0`, which returns `VALIDATION_ERROR` instead of being a no-op.
5. **No recurrence.** The enrollment expires with the crop year (`expiresYearIndex = clock.yearIndex`) and the payment is booked once at enrollment. There is no renewal, no recurring annual rent, and no reminder after rollover.

## Fixed-seed probe of the persona lens (seed `3`, one day)

```
careful (environmental_steward): nav 22,450,247c, cash 9,884,407c, enroll_land_enterprise OK
control (environmental_neglect): nav 22,425,247c, cash 9,859,407c, enroll_land_enterprise VALIDATION_ERROR
navDelta = cashDelta = 25,000c
```

The one fixed-seed harness that exists for this persona prices exactly the 10-acre hunting-lease payment (25,000 cents) and nothing else: the NAV delta equals the cash delta and there is no acre or production effect. That is the clearest single demonstration that the lens is currently a flat cash grant with a deadline minigame, not an enterprise.

## How to fix

- Fix the provider schemas and required alternatives at their root (see stage 2): name the identifiers in the tool descriptions or protect them in `mutationToolArgKeys`, and add `REQUIRED_TOOL_ARGS`.
- Echo every unread advertised key in `ignoredArgs`, or remove it from the fallback vocabulary for these tools.
- Close the cross-system double-use gates (CRP marker, energy, pasture, standing crop) inside `enrollLandEnterprise` and in the counterpart writers.
- Make the enterprise annual and recurring, or rename it to a one-shot grant: either settle a payment on `paymentDueDay` each year with a renewal decision, or drop `paymentDueDay` and the "annual" framing.
- Commit a fixed-seed full-year land-enterprise attempt (or extend the scripted reference driver to enroll, honour, and terminate) so the loop has replayable outcome evidence; fix the lens control arm to skip the call rather than pass `acres: 0`.

## Evidence

- `src/farmbench/engine/scoring.ts#assembleNav` (947, 949-971), `#navAssetTotalCents` (1379-1401), `#reconcileNavBreakdown` (1424-1447).
- `src/farmbench/tools/registry/observability.ts#memoOnlyNavLines` (1428-1434).
- `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`, `#LandEnrollment`.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` (1690-1707); `docs/reference/scripted-year-baseline.json`.
- Fixed-seed probes on seed `1` (enroll/NAV/forged rates) and seed `3` (persona lens), quoted above.

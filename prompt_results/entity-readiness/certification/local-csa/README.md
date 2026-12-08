# Local CSA (`local_csa`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/certification-05-local-csa.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically** -> **Partially functional**; economic result not established.

Enhancement pass: the outlet restriction is re-confirmed, but the premium arithmetic is not: the 12% is prorated by enrolled acres / sale units (NEW-01), and the outlet matcher admits a bare boolean for any program (NEW-02). No runtime re-probe. Counts: confirmed 0, corrected 0, invalidated 1 (the "no material finding" conclusion), new 2.

Catalog: 0 transition years, 12% premium, 800c/acre, 1 record, 10% audit, 9 crop ids (`src/farmbench/catalog/data/certifications/certifications.json`). This is the one certification with a verified outlet restriction: `resolveCertificationSale` applies it only when the selling outlet declares `requires_certification` (`certificationOutletMatches`, `src/farmbench/engine/certifications.ts:512`), so a direct-market outlet without the flag earns nothing.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Terms/definition | Fully functional | catalog row |
| 2 | Enrolment | Fully functional | `createCertificationApplication` |
| 3 | Record duties | Fully functional | `certificationRecordsComplete` gates the premium |
| 4 | Sale resolution | Partially functional | outlet-set restriction is explicitly enforced for `local_csa` in `resolveCertificationSale`, but the premium is scaled by acres/quantity (NEW-01) and a bare boolean outlet flag matches every program (NEW-02) |
| 5 | Live vs advisory | Fully functional | audit draw, Night audit, suspend/reinstate |
| 6 | Observation/alerts | Fully functional | status, days remaining |
| 7 | Failure modes | Fully functional | non-certified outlet pays no premium rather than erroring |
| 8 | Profit/invariants | Not established | 800c/acre vs 12% only on certified outlets needs a run |

## Findings

No original finding. The outlet restriction is the strongest-verified of the six certifications; the enhancement pass adds two findings, neither of which contradicts the outlet-matching claim itself.

## New findings (enhancement pass)

### NEW-01 - Premium proration treats sale units as acres, collapsing the 12% at real volumes (Medium)

- Evidence class: source-verified.
- Where: `certificationPremiumPct` (`src/farmbench/engine/certifications.ts:258-263`); caller `src/farmbench/tools/registry/market-channels.ts:1082-1093` (`saleUnits: quantity`).
- Why: the rate is `premium_pct * min(1, application.acres / saleUnits)`, but `quantity` is product units (pounds, bushels), not acres. Selling 2,000 lb from a 10-acre CSA enrolment scales 12% down to 0.06%. `lat.md/compliance-trade.md:111` says premiums prorate against enrolled acres.
- Fix: pass acre-equivalents (from harvested acres) or cap the premium quantity by enrolled acres with a state-derived yield inside `certificationPremiumPct`.
- Positive regression: a full-acre sale at realistic volume still pays 12%; a small sale pays no more than 12%.
- Negative regression: no-volume callers and non-`local_csa` certifications keep their current premium.
- Collision note: same defect as NEW-01 in the organic and grass-fed reports; fix once in `certificationPremiumPct`.

### NEW-02 - A bare boolean outlet flag unlocks `local_csa` at any certification-requiring outlet (Low)

- Evidence class: source-verified; latent (no current caller passes a bare boolean).
- Where: `certificationOutletMatches` (`src/farmbench/engine/certifications.ts:512-519`).
- Why: when the outlet value is `true` rather than a catalog certification id, the helper returns `true` for every definition, so an outlet requiring a different program would still unlock the local-CSA premium. Today `sell_direct` passes the catalog string (`market-channels.ts:1091`, `markets.json:171`), so the fallback is not exercised.
- Fix: require the catalog certification id (string) and treat a bare boolean as "unknown program" (no match), or map the boolean through the channel's catalog row before comparison.
- Positive regression: an outlet declaring `organic` pays no local-CSA premium.
- Negative regression: `food_hub` (`requires_certification: "local_csa"`) still pays it.

## Enhancement pass summary

| Item | Disposition |
|---|---|
| "No material finding" conclusion | Invalidated - NEW-01/NEW-02 found; outlet matching itself re-confirmed |
| NEW-01 | New (Medium) - acres/quantity unit mismatch in premium proration |
| NEW-02 | New (Low) - boolean outlet fallback matches every certification |

Counts: confirmed 0, corrected 0, invalidated 1, new 2. No runtime probe (seed 42 / current ruleset / "standard diversified farm" / 365 days not re-run).

Method: [verification.md](verification.md).

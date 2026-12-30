# 03 — Transition definition

**Question:** check `ORGANIC_TRANSITIONAL_DEFINITION`; is the transitional status honoured by the sale path?

## Definition and reachability

`ORGANIC_TRANSITIONAL_DEFINITION` lives at
`src/farmbench/engine/certifications.ts:25–39`: `transition_years: 0`, `premium_pct: 9`,
`audit_probability_pct: 35`, `fee_cents_per_acre: 1500`,
`annual_record_requirement: 2`, `crop_ids: ['*']` (catalog file lists 15 crops).

`certificationsWithTransitional` (`certifications.ts:175`) appends it to any definition list that
does not already contain `id: 'organic_transitional'`. That helper is the live path for:

- enrolment and status reads — `src/farmbench/tools/registry/certification.ts:36`;
- suspension reinstatement — `src/farmbench/tools/registry/compliance.ts:1079`;
- the yearly audit sweep — `src/farmbench/engine/finance/lending-night.ts:183`;
- livestock sales — `src/farmbench/tools/registry/markets.ts:1316,2338`.

The crop sale handlers read the **catalog** list directly rather than the helper:
`markets-tool-sell-spot.ts:384`, `market-channels.ts:1264`, `logistics.ts:1991`,
`markets-specialty.ts:1906`. Today this is harmless because
`src/farmbench/catalog/data/certifications/certifications.json` already carries an
`organic_transitional` row. If a catalog drops that row, the sale path would silently stop paying
the transitional premium while `get_certifications` still advertised it (finding F5).

## Is transitional status honoured at settlement?

`activeCertifications` (`certifications.ts:246`) keeps only applications whose
`certificationStatus` is `certified`; `certificationStatus` (`:79`) derives `certified` from
`startedAt + transition_years * 365` (or `certifiedAt`). For `transition_years: 0` the application
is certified the moment it is created, so the sale path honours it immediately.

Multi-year definitions are carried over as `applying` and excluded from
`activeCertifications`, so no premium is paid. This matches
`lat.md/compliance-trade.md` (`#Certifications`): "the catalog's three-year organic transition
cannot pay inside 365 days".

## Seed-1 probe (runtime-probed)

- `CERT_PAID_HERD` (organic_transitional): `apply` returns `daysRemaining: 0`,
  `status: certified`; `sell_spot` returns `certificationPremiumPct: 9` and effective price
  421c vs 385c base (1.09×).
- `ORGANIC_TRANSITION` (3-year `organic`, `confirm:true`): `status: applying`,
  `daysRemaining: 918` at sale time, `sell_spot` returns no `certificationPremiumPct`
  (effective price 385c, identical to BASE).
- `LOCAL_CSA_PAID` (0-year `local_csa`): `sell_direct` pays `certificationPremiumPct: 12`.

## Evidence class

- `runtime-probed` (seed 1): `CERT_PAID_HERD`, `ORGANIC_TRANSITION`, `LOCAL_CSA_PAID`.
- `source-verified`: `certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION`,
  `#certificationsWithTransitional`, `#certificationStatus`, `#activeCertifications`;
  call-site lines above.

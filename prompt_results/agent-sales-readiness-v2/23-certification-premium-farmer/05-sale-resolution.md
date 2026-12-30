# 05 — Sale resolution

**Question:** trace `resolveCertificationSale`; is the premium actually paid through the public tool?

## Wiring

`resolveCertificationSale` is `src/farmbench/engine/certifications.ts:1133`. It is called from
seven public sale sites:

- `src/farmbench/tools/registry/markets-tool-sell-spot.ts:388` — `sell_spot`
- `src/farmbench/tools/registry/market-channels.ts:1280` — `sell_direct`
- `src/farmbench/tools/registry/logistics.ts:1998` — `settle_elevator` / haul settlement
- `src/farmbench/tools/registry/markets.ts:1314` and `:2336` — contract / direct / livestock paths
- `src/farmbench/tools/registry/markets-specialty.ts:1906` — specialty contract settlement
- `src/farmbench/tools/livestock/registry-livestock-sales.ts:1012` — processor sales

## Resolution order (per sale)

1. `activeCertifications(...)` filtered by `certificationCoversCrop`, processor/outlet match,
   so a suspended or `applying` claim is never eligible.
2. `certificationPremiumPct(... requireRecords: true)` → `premiumPct` (0 unless records filed).
3. For every active claim whose records are incomplete, `certificationAuditDecision`
   (`certifications.ts:697`) resolves the one seeded draw per application-year and persists the
   outcome marker (fired/skipped) so a later sale cannot re-roll.
4. If the draw fires: `suspendCertification`, `recordViolation('certification_fraud')` and
   `settleCertificationFraudFines` (50,000c, `compliance.ts:887`), and `fraudCaught` is set so
   `basePaidPct` becomes 0.
5. A withheld notice is appended (`NOTICE-CERT-PREMIUM-WITHHELD`) and the sale response carries
   `premiumWithheldReason`, `recordsIncompleteApplicationIds` and `suspendedApplicationIds`.
6. Cumulative eligibility: `min(saleUnits, max(0, acres*200 - used)) / saleUnits` scales
   `paidPct`, persisted in `programsState.funds['cert_premium_units:<app>:<year>']`.

The caller-supplied `price` is never passed into the resolver. `sell_spot` refuses a caller
`priceCentsPerUnit` with `INVALID_SALE / CALLER_PRICING_IGNORED` before the premium math
(`markets-tool-sell-spot.ts` — verified at runtime).

## Seed-1 probe (runtime-probed)

| Arm | Sale | `certificationPremiumPct` | Effective price | Gross revenue |
|---|---|---|---|---|
| BASE | `sell_spot` | — | 385c | 616,385c |
| CERT_PAID_HERD | `sell_spot` | **9** | **421c** | **679,494c** |
| CERT_SKIPPED_DRAW | `sell_spot` | — (withheld) | 385c | 616,385c |
| LOCAL_CSA_PAID | `sell_direct food_hub` | **12** | 450c | 726,300c |
| ORGANIC_TRANSITION | `sell_spot` | — (`applying`) | 385c | 616,385c |

Cash delta on the first sale (quantity ~1,601–1,614 bu): BASE +614,844c;
CERT_PAID_HERD +677,795c. Second sale in CERT_PAID_HERD again paid
`certificationPremiumPct: 9`.

Caller-price probe: `sell_spot { quantity: 1, priceCentsPerUnit: 999999 }` →
`INVALID_SALE` with `rejectionCode: 'CALLER_PRICING_IGNORED'`,
`ignoredArgs: ['priceCentsPerUnit']`, `reason: 'spot price is engine-controlled'`.

## Important constraint the probe surfaced

The premium is gated on `certificationRecordsComplete`, and the only corroborated evidence path
reachable through public tools is a **herd procedure** (`manage_livestock action=tag_id` on
`H-001`, then `log_certification_record` with `herdId`, `day`, `yearIndex`). Field evidence is
refused because completed work orders carry `dueDay: null` (see `06-audit-failure.md` F1).
So the premium is paid through the public tool, but only after the herd-procedure workaround; a
crop-only farm cannot reach it.

## Evidence class

- `source-verified`: `certifications.ts#resolveCertificationSale` (1133) and the seven sale
  call sites; `compliance.ts#INSPECTION_FINE_CENTS.certification_fraud` (887).
- `runtime-probed` (seed 1): all eight arms, sale payload and ledger cash deltas.

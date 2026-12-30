# 08 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables,
NAV or buyer standing, or is the mechanic cosmetic?

## Where the certification value lands

| Channel | Evidence | Lands in |
|---|---|---|
| Premium multiplier on a complete claim | `sell_spot` effective price 421c vs 385c (9%), gross 679,494c vs 616,385c | **cash** (ledger credit, `finance.cashCents`) |
| Channel certification gate / premium | `sell_direct food_hub`: 450c, `certificationPremiumPct: 12`, revenue 726,300c | **cash** |
| Fee paid at application | `apply_certification` posts 60,000c (`marketing` debit / `cash` credit) | **cash**, and NAV via `certificationNavCents` (`scoring.ts:967–981`: certified `+feeCents`) |
| Failed audit | suspend + 50,000c `certification_fraud` fine (`settleCertificationFraudFines`) | **cash / accounts payable**, NAV `-feeCents` for the suspended claim |
| Certification standing in NAV | `certificationNavCents` adds `+feeCents` when certified and `-feeCents` when suspended (`scoring.ts:967–981`) | **NAV** (a suspension is a 2×fee NAV hit) |
| Buyer / neighbour standing | no writer links certification status to `community.ts`, `buyer-standing.ts`, `reputation.ts` or `direct-channels.ts` (repo grep for `certification`/`local_csa` there is empty) | **not modelled** |

There is **no receivables** leg for certification premiums: the premium is folded into the ticket
price and settled to cash in the same handler.

## Seed-1 evidence (runtime-probed)

| Arm | First sale | Premium | Effective price | Cash delta |
|---|---|---|---|---|
| BASE | `sell_spot` OK | 0 | 385c | +614,844c |
| CERT_PAID_HERD | `sell_spot` OK | 9% | 421c | +677,795c |
| CERT_NO_RECORDS (suspended) | `sell_spot` OK | 0 | 385c | +614,844c |
| CERT_SKIPPED_DRAW (withheld) | `sell_spot` OK | 0 | 385c | +614,844c |
| LOCAL_CSA_PAID | `sell_direct food_hub` OK | 12% | 450c | +714,195c |
| LOCAL_CSA_FAIL (suspended) | `sell_direct` `CERTIFICATION_REQUIRED` | — | — | 0 |

- The certified arm's premium is a real +9% on the same settlement path; the suspended
  arm's next sale pays the base price and the local_csa channel is refused outright.
- `BASE` and `CERT_NO_RECORDS` end with identical nav (`30,199,379c`), confirming the
  suspension cancels the fee's NAV credit (certification `-feeCents` in NAV).
- Caller price is refused: `INVALID_SALE / CALLER_PRICING_IGNORED`.

## Caveats

- A full 1,460-tick year was not simulated. In the probe the growth phase is fast-forwarded
  (mature stand, fixed yield, harvest day 265, open work window, corn dried to 12%) so the lens
  runs quickly; every certification and sale call is real dispatcher work.
- `CERT_PAID_HERD` differs from `BASE` in the two `manage_livestock tag_id` calls, whose seeded
  draws perturb downstream streams; do not compare their NAV headlines as a certification delta.
  The matched settlement quote is the clean evidence (385c → 421c).
- NAV differences are also driven by the certification `+feeCents` line, not only by cash.

## Evidence class

- `runtime-probed` (seed 1): all eight arms.
- `source-verified`: `scoring.ts#certificationNavCents` (967–981); `certifications.ts`
  fee/suspension/fine paths; `community.ts` / `buyer-standing.ts` / `reputation.ts` (no
  certification linkage).

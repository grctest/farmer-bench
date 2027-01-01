# Stage 2 — Cull signals

> **Post-remediation status (2026-12-31):** DC-03 and DC-06 are implemented and verified — `cull_livestock` now prices through the shared `cullQuoteForHerdState` class curve, and `sales.culls` publishes a matching `cullLivestockPayoutCentsPerHead`. The audit below is retained as the pre-remediation snapshot.

Trace the state-derived cull class, weight/condition value, dry-off timing, SCC
and lateness; verify caller labels can only worsen, never upgrade, the quote.

Evidence class: `source-verified`. Runtime: not re-probed.

## Where the cull signal is computed

| Element | Owner symbol | What it does |
|---|---|---|
| Cull class | `livestock-cohorts.ts#cullClassForHerd` (`:1525`) | Dairy: `dairy_cow` if `agedOut` (`age >= lifespanDays`), `highScc` (`scc * 1000 >= sccPenaltyMin`), `chronicMastitis` (`mastitis >= 3`), `lowYield` (`dailyMilkKg < 15` while lactating), `openTooLong` (`breeding.status === 'open' && daysOpen > 120`), `condition <= 2`, or `health < 70`; otherwise `prime`. Also returns `monthsLate` and a human `reason`. |
| Months late | same | `min(12, max(0, floor((age-lifespan)/30), floor((daysOpen-120)/30), floor((lactationDay-305)/30)))` for dairy. |
| Weight/condition value | `livestock-breeding.ts#defaultCullPriceCentsPerHead` (`:135`) → `cullValueCents` (`:87`) | `weightKg * priceCentsPerKg * conditionFactor`, `conditionFactor = 0.6 + ((condition-1)/4)*0.4`. Defaults: `DEFAULT_CULL_WEIGHT_KG.dairy_cow = 600`, `DEFAULT_CULL_PRICE_CENTS_PER_KG.dairy_cow = 233`. |
| Dry-off timing | `dairy-operations.ts#shouldDryOff` (`:1042`) | `daysInMilk >= CALIBRATED_DAIRY.lactationDays - dryPeriodDays` = 305 − 60 = **245 days**. `manage_dairy action=dry_off` refuses before the economic window. |
| Class curve | `livestock-ration.ts#cullPriceCurve` (`:1452`) with `CULL_CLASS_DISCOUNT` (`registry-livestock.ts:2668`) | `prime 1.0`, `dairy_cow 0.60`, `open_cow 0.72`, `aged_sow 0.40`, `lame_ewe 0.55`, `spent_hen 0.25`; `monthsLate` applies the lateness step. |
| Pre-trade quote | `registry-livestock.ts#cullQuoteForHerd` (`:2625`) | Combines `liveSaleListedPriceCentsPerHead(herd, animalIds)` (per-animal weights when scoped) × `cullPriceCurve` × `procedureAdjustedSaleCents(settled, procedureSaleMultiplier(herd.procedures, day))`. Returns `cullClass`, `monthsLate`, `reason`, `priceCentsPerHead`. |
| Observation quote | `observe-views.ts:2298-2325` | `sales.culls[]` publishes `readQuoteCentsPerHead` from the same class curve, with `enablingTool: 'manage_livestock action:sell'`. |

## Caller-label discipline (`manage_livestock action=sell`)

`registry-livestock.ts#sellLivestock` (`:2770`) recomputes
`cullQuoteForHerd`, then reads caller `cullClass` / `monthsLate`:

- `cullClass` is accepted only when its `CULL_CLASS_DISCOUNT` is **lower** than
  the state class; otherwise it is pushed to `rejectedCullArgs` and ignored.
- `monthsLate` is accepted only to **increase** the state months-late figure;
  a smaller caller value is rejected.
- Caller `priceCentsPerHead` / `priceCentsPerKg` are always ignored and echoed
  in `ignoredArgs`.

So caller labels can only worsen the quote. `source-verified`.

## Outlet divergence (DC-03)

The same state-derived `cullClass` is **not** consumed by
`animal-care.ts#cull_livestock` (`:997`). That handler:

1. Calls `liveHeadSaleGateBlock` (gate parity is fine).
2. Pays `defaultCullPriceCentsPerHead(speciesId, avgWeightKg, conditionScore) ×
   headCount × transportWelfare({condition:'standard', hours:4, ...}).payoutMultiplier`.
3. Returns `cullClass` as *advisory data only* (`cullAssessment.cullClass`),
   with no class curve, no welfare multiplier, no procedure adjustment, no
   buyer commission.

For a state `dairy_cow` class (discount 0.60) the two outlets differ by roughly
`0.97 × 1.0` (`cull_livestock`) vs `0.60 × 0.97 × 0.98 ≈ 0.57` (`action=sell`)
of the same listed value — `cull_livestock` pays ~70 % more. Full comparison is
in [stage-5-cull-outlets.md](stage-5-cull-outlets.md) and
`findings-and-fixes.md` DC-03.

## Signal inventory table

| Signal | State source | Published on | Consumed by settlement? |
|---|---|---|---|
| Cull class | `cullClassForHerd` | `get_observation.sales.culls[].cullClass`; `cull_livestock` reply (advisory) | `manage_livestock action=sell` / `send_to_processing` yes; `cull_livestock` no |
| Months late | `cullClassForHerd` | observation + sell reply | sell / processing yes; `cull_livestock` no |
| Weight | `herd.avgWeightKg` or species default | observation / status `avgWeightKg` | yes all outlets |
| Condition | `herd.conditionScore` or `conditionScoreFromHealth` | status / observation | yes all outlets |
| SCC / mastitis | `herd.scc`, `herd.mastitis` | status, dairy status | yes via cull class on sell/processing |
| Dry-off | `lactationDay` vs 245 | status (`lactationDay`) | not in cull pricing; dry-off tool only |
| Caller class / lateness | caller args | `rejectedCullArgs` on sell | only when worsening; ignored on cull_livestock |

## Gate verdicts

| Gate | Result |
|---|---|
| Exposed | pass for the sell quote; observation advertises sell as the enabling tool |
| Reachable | pass — `get_observation` is phase `*` |
| Executed | pass — quote recomputed from live state each call, never from caller labels |
| Effective | **partial** — the quote is honoured by two outlets and ignored by the third (`cull_livestock`), so the advertised signal does not price every outlet (DC-03) |
| Observable | pass for class/lateness; **missing** a quote for `cull_livestock` itself (DC-06) |
| Settled / durable | pass for sell/processing (settle from `cullQuoteForHerd`); `cull_livestock` settles from a different helper |
| Repeatable | pass |

## Related stage links

- Caller-price rejection and commission math: [stage-5-cull-outlets.md](stage-5-cull-outlets.md)
- Sell-side settlement and NAV: [stage-7-profit.md](stage-7-profit.md)


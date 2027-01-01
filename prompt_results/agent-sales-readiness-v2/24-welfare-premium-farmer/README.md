# The welfare-premium farmer — sales-readiness audit

Audit of `prompts/sales-prompts/24-welfare-premium-farmer.md` against the current
tree.
Re-derived 2026-12-29 with source verification and a fixed-seed (`--seed 1`)
dispatcher probe.

## Verdict (post-implementation, 2026-12-30)

**Works end-to-end and every finding from the 2026-12-29 audit is now closed —
the welfare score→price→cash chain is live, the below-50 penalty band is
steep, the minimum standard is reachable through care neglect, and all
observability and refusal-code gaps are fixed.**

All seven flagged items are implemented and verified (see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30)
for the per-finding table and evidence):

- **H-1** — the below-50 band now discounts `0.85 + score/50*0.12`
  (`0.968` at 49, `0.953` at 43, `0.85` at 0) and the table is published in
  `lat.md/livestock-systems.md#Welfare and husbandry`.
- **H-2** — `LOT_NOT_CONTAMINATED` and `LOT_NOT_REFUSED` (plus
  `CONTROL_ZONE_BLOCK` / `RESIDUE_HOLD_ACTIVE`) are registered result codes;
  `LOT_QUARANTINED` / `FEED_SAFETY_HOLD` were already registered. A clean-lot
  disposal now returns a usable refusal instead of `HARNESS_ERROR`.
- **M-1** — `get_herd_status` publishes the same `welfare` block as the
  observation.
- **M-2** — `processor_delivery` is published in `MANAGE_LIVESTOCK_ACTIONS`,
  the tool description and `lat.md` (already fixed in tree).
- **M-3** — stale bedding scores `0`, so a neglected, well-spaced confined layer
  flock floors at `47 < 50` and the penalty band is reachable through care
  neglect.
- **M-4** — `perform_species_chore collect_eggs` books a saleable egg lot on an
  unregistered layer flock and its description matches (already fixed in tree).
- **L-1..L-5** — saleable lottery quotes carry `welfareMultiplier` and
  `welfareAdjustedQuoteCentsPerUnit`; `welfareCertification` distinguishes the
  certification premium (`certificationPremiumPct`) from the score premium
  (`welfareScorePremiumMaxPct`); caller `premiumPct` args are echoed as ignored;
  transport-floor rejections use `DELIVERY_TRANSPORT_WELFARE_REJECTED`; `feed`
  names `order_input` when the ration lot is missing.

Regression coverage lives in
`tests/unit/engine/agent-sales-readiness-v2-welfare-premium.test.ts` (15 tests,
all passing). See [verification.md](verification.md#post-implementation-verification-2026-12-30)
for the exact commands and results.

## Original audit verdict (2026-12-29)

**Works end-to-end — the welfare score→price→cash chain is live; the penalty
band below 50 is weak and two observability gaps remain.**

- **What works.**
  - `get_observation` shows the welfare score, band, 65 premium floor, 50 minimum
    standard, per-herd `premiumMultiplier`, covered products and processor
    outlets before any sale (seed-1 `OBSERVE`).
  - Care actions are reachable and move the score: feed + water + bedding +
    vaccinate + vet took the layer flock 80 → 87, multiplier 1.034 → 1.05
    (`CARE`).
  - `welfarePremiumMultiplier` is **not** advisory; it is multiplied into the
    settled amount on product sales, live-head sales, auctions and processor
    payouts. A 12-egg sale at score 87 returned 336c vs 320c base, cash +335c
    (`SELL_HIGH`). Over a 365-day season it landed **4,980c of premium** on
    121,766c of egg revenue across 136 sales (welfare 76–87, multiplier
    1.025–1.05); the flock declined 60 → 0 head so the premium stream ends around
    day 140.
  - Below 50 is a real penalty: score 43 settled at multiplier 0.986, revenue
    316c vs 320c base (`SELL_LOW`), and `send_to_processing` rejected the load
    with `DELIVERY_REJECTED` "welfare below processor floor" while head and cash
    stayed unchanged (`PROCESSOR_LOW`).
  - `WELFARE_MINIMUM_STANDARD` is enforced on delivery: it gates
    `processorDeliveryAcceptance` / `processorTransportSettlement`, the broiler
    grade (`meatChickenGrade`), processor pickup risk/penalty
    (`processorPickupRisk`/`processorPickupOutcome`) and welfare-certification
    readiness (`certificationPracticeReady`).
  - Public sale uses the engine quote only: `sell_product` with a caller
    `priceCentsPerUnit` returns `INVALID_SALE` ("product price is
    catalog-controlled"); `grade`, `buyerStanding`, weight and transport
    attestations are ignored (`CALLER_PRICE`).
- **Broken / missing.**
  1. **HIGH — the below-50 penalty is nearly flat.** 0.9 + score/50×0.1 gives
     0.998 at 49 and 0.986 at 43; a herd one point below the standard is
     discounted 0.2%. ([04-penalty-band.md](04-penalty-band.md))
  2. **HIGH — a quarantined egg lot returns an unregistered result code.** A
     welfare-driven floor-egg contamination makes `sell_product` return
     `HARNESS_ERROR ... unregistered result code LOT_QUARANTINED` instead of a
     usable refusal; `dispose_contaminated_eggs` has the same problem with
     `LOT_NOT_CONTAMINATED`. ([findings-and-fixes.md](findings-and-fixes.md) H-2)
  3. **MEDIUM — `get_herd_status` has no welfare block.** The natural per-herd
     read tool reports the care ledger and pickup risk but not the score or
     multiplier; only `get_observation` shows it.
     ([01-orientation.md](01-orientation.md))
  4. **MEDIUM — `manage_livestock action=processor_delivery` is undocumented.**
     It is live (rejects below 50, pays 1.05 above 65) but absent from
     `MANAGE_LIVESTOCK_ACTIONS`, the tool description and `lat.md`; the
     documented `processor_queue` is read-only. `send_to_processing` is the
     published outlet. ([05-minimum-standard.md](05-minimum-standard.md))
  5. **MEDIUM — the 50 floor is unreachable through care neglect alone.** A
     60-head, properly spaced layer flock floors at exactly 50 even with no care;
     crossing below requires overstocking, high SCC or a negative procedure score.
     ([04-penalty-band.md](04-penalty-band.md))
  6. **MEDIUM — duplicate egg-collection paths disagree.** The
     `perform_species_chore collect_eggs` description says "counting only, no
     saleable lot" (the engine books a saleable lot) and the chore returns
     `PRECONDITION_FAILED` without a poultry laying batch, while
     `manage_livestock action=collect` works without one.
     ([07-public-sale.md](07-public-sale.md))
  7. **LOW — sales quotes lack the welfare-adjusted price**, the
     `welfareCertification.premiumPct: 8` (certification) is not distinguished
     from the score premium, `premiumPct` caller args are silently dropped, and
     two processor rejections share the `DELIVERY_REJECTED` code.

## Evidence summary

| Check | Evidence class | Result |
|---|---|---|
| Observation shows welfare score / 65 floor / 50 minimum / sale terms | `runtime-probed` (seed 1) | pass (`welfareCertification` + `herds[].welfare`) |
| `get_herd_status` shows welfare | `runtime-probed` (seed 1) | **fail** (no `welfare` field) |
| Care actions move welfare score upward | `runtime-probed` (seed 1) | pass (80 → 87) |
| `welfarePremiumMultiplier` has live cash callers | `source-verified` + `runtime-probed` | pass (not advisory) |
| Score > 65 raises cash | `runtime-probed` (seed 1) | pass (1.05, +16c on 12 eggs) |
| Score < 50 applies a real penalty | `runtime-probed` (seed 1) | pass (0.986 at 43) — weak (H-1) |
| `WELFARE_MINIMUM_STANDARD` enforced on delivery | `runtime-probed` (seed 1) | pass (processor `DELIVERY_REJECTED`) |
| `processorDeliveryAcceptance` rejects/reprises | `runtime-probed` (seed 1) | pass (reject at 43; 1.05 at 87) |
| `sellLivestockProduct` engine quote used | `runtime-probed` (seed 1) | pass |
| Caller-supplied prices rejected | `runtime-probed` (seed 1) | pass (`INVALID_SALE`, ignored args) |
| Quarantined egg lot refusal | `runtime-probed` (seed 1) | **fail** (`HARNESS_ERROR`, unregistered `LOT_QUARANTINED`) |
| 365-day season settlement | `runtime-probed` (seed 1) | pass — 136 egg sales, 4,980c premium on 121,766c revenue; flock 60 → 0 head |

## Report contents

- [01-orientation.md](01-orientation.md) — is welfare visible before marketing?
- [02-care-actions.md](02-care-actions.md) — care actions move the score
- [03-premium-helper.md](03-premium-helper.md) — live callers of `welfarePremiumMultiplier`
- [04-penalty-band.md](04-penalty-band.md) — below 50 at settlement
- [05-minimum-standard.md](05-minimum-standard.md) — `WELFARE_MINIMUM_STANDARD` enforcement
- [06-processor-acceptance.md](06-processor-acceptance.md) — `processorDeliveryAcceptance`
- [07-public-sale.md](07-public-sale.md) — `sellLivestockProduct` + caller prices
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — 365-day cash/NAV evidence
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fixes
- [verification.md](verification.md) — anchors, contracts and probe transcript
- [probes/probe-welfare-premium-season.ts](probes/probe-welfare-premium-season.ts) — seed-1 dispatcher probe
- [probes/probe-welfare-premium-season.arms.jsonl](probes/probe-welfare-premium-season.arms.jsonl) — raw arm output
- [probes/probe-welfare-premium-season.season.jsonl](probes/probe-welfare-premium-season.season.jsonl) — 365-day season output

## Method

- Docs read: all non-test `lat.md` docs plus `README.md`; focus on
  `lat.md/livestock.md`, `lat.md/livestock-systems.md#Welfare and husbandry`,
  `lat.md/compliance-trade.md`, `lat.md/community-welfare.md#Animal care`.
- Runtime probe: `bun prompt_results/agent-sales-readiness-v2/24-welfare-premium-farmer/probes/probe-welfare-premium-season.ts <ARM>`
  with `--seed 1`; arms `OBSERVE`, `CARE`, `SELL_HIGH`, `SELL_LOW`,
  `PROCESSOR_HIGH`, `PROCESSOR_LOW`, `PROCESSOR_DELIVERY`, `CALLER_PRICE` and
  a 365-day `SEASON` loop. Every sale/care/collect call is real dispatcher work
  on unchanged engine code.

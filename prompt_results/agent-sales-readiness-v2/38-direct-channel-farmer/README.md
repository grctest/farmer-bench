# 38 - The direct channel farmer

Scope: direct, CSA and food-hub sales - standing-scaled premiums, daily
capacity, packing labour, certification gates and buyer standing - traced
through the public tool surface over a 365-day season.

Fixed evidence setup (audit brief): seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. No dispatcher probe was run;
runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional; re-verification did not change it)

Enhancement pass: 6 original findings re-verified against current source - 6 confirmed, 0 corrected, 0 invalidated, 2 new (NEW-01 Medium capacity authority, NEW-02 Low uncapped channel read). Enhanced totals: Medium 5, Low 3. See findings-and-fixes.md.

- Technical support: **Partial.** `sell_direct` is a real, registered tool that
  prices from the catalog and engine, enforces capacity and certification,
  charges labour, and feeds standing back into the next premium. The channel
  read model has several orientation defects (premium misreported, stale daily
  counters, certification gate that can disagree with settlement), and the
  livestock-product branch bypasses standing-scaled pricing.
- Economic result: **Partial.** Premium net of labour is real for crop sales and
  standing does feed back; the livestock branch and read-model defects make the
  advertised numbers unreliable before a sale.

## Findings summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 4 |
| Low | 2 |

Full detail: [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partial |
| 2 Premium | [stage-2-premium.md](stage-2-premium.md) | Functional for crops; livestock branch partial |
| 3 Capacity | [stage-3-capacity.md](stage-3-capacity.md) | Functional on sale; read model stale |
| 4 Labour | [stage-4-labour.md](stage-4-labour.md) | Functional |
| 5 Standing | [stage-5-standing.md](stage-5-standing.md) | Functional for crops |
| 6 Certification gates | [stage-6-certification-gates.md](stage-6-certification-gates.md) | Functional; read-model divergence |
| 7 Catalog and tools | [stage-7-catalog-tools.md](stage-7-catalog-tools.md) | Functional |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | Partial |

Method, queries and evidence classes: [verification.md](verification.md).

Design references: `lat.md/marketing-channels.md#Direct channels`,
`lat.md/compliance-trade.md#Certifications`,
`lat.md/community-welfare.md#Counterparty reputation`, root `README.md`.

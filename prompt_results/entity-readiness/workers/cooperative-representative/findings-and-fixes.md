# Findings and fixes - `neighbour-coop`, `coop_contract` channel

## COOP-A1 - Co-op premium depends on neighbour standing, not co-op equity or delivery history (Low)

- Evidence: `COOP_PREMIUM_NEIGHBOUR_BAND` gates the premium on the `friendly` neighbour band (`src/farmbench/tools/registry/community.ts`; `lat.md/community-welfare.md`), while equity/delivery standing is tracked separately.
- Fix: Document the premium authority explicitly, or blend delivery standing into the premium with a published formula.
- Positive regression: A friendly neighbour with zero deliveries still shows the premium rule.
- Negative regression: An unfriendly neighbour gets no premium.

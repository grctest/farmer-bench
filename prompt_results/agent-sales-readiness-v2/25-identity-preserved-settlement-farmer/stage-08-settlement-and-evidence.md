# Stage — Settlement and evidence

Audit lens: Conforming IP lots earn a capped premium, failed lots a discount, and identity gates must fail closed.

## What this stage checks

Does a fixed-seed year show value landing in cash/receivables/NAV?

## Sources consulted (re-run)

`docs/reference/scripted-year-baseline.json#mechanicScenarios` (`specialty_ip_malting_sale`); `#lensCounterfactuals` (lens 25, seed 3, deltaCents 12948); `lifecycle-drivers-environmental.ts:1195-1201`

Design intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/catalog-domains.md`.

## Verified result

PARTIAL — the committed scenario's tool codes are `get_malting_n_guidance`, `end_phase`, `end_phase`, `sell_spot` (46,000c spot grain, not specialty settlement); the lens is a synthetic corn IP premium.

## Findings

Linked findings: [F-01](findings-and-fixes.md#f-01), [F-02](findings-and-fixes.md#f-02)

## Fix pointer

Add a sign→document→sample→settle scenario and a real IP-gate counterfactual.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).

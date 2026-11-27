# Audit pack: cheese (processing-01-cheese-line.md)

Source-only individual-entity readiness audit. All stages share one engine trace; entity specifics are recorded below.

## Verdict

**Overall: Partially functional.** Technical support: Source-present and reachable end to end; the previously reported missing idempotence, duplicate-batch, lien-by-lot and spoil-ledger defects are fixed in current source. Economic result: Not demonstrated (no runtime probe); 8,500¢/kg is a register price, not a proven realised price, and raw milk supply plus payback are unproven by source alone.

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Evidence labels: `source-verified` = current source/doc; `committed-artifact` = dated checked-in evidence; `runtime-probed` = none; `historical` = prior reports. Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Entity parameters (source-verified)

| Field | Value |
|---|---|
| cheese | Farmhouse cheese: capital 9,000,000¢; 120 kg/day raw; labour 18 min/kg; energy 420¢/kg; yield 0.11; shelf life 60 d; grade artisan; input milk; price 8,500¢/kg |
| Derived | source arithmetic: 13 kg finished output at full raw capacity (round(120*0.11)); 60-day life fits a 365-day horizon. |

## Stage index

| Stage document | Verdict |
|---|---|
| [stage-01-identity-and-line-profile.md](stage-01-identity-and-line-profile.md) | Fully functional |
| [stage-02-build-and-capital.md](stage-02-build-and-capital.md) | Fully functional |
| [stage-03-batch-processing-and-lot-minting.md](stage-03-batch-processing-and-lot-minting.md) | Fully functional |
| [stage-04-shelf-life-and-spoilage.md](stage-04-shelf-life-and-spoilage.md) | Fully functional |
| [stage-05-sale-gate-and-price-authority.md](stage-05-sale-gate-and-price-authority.md) | Partially functional |
| [stage-06-postharvest-interaction.md](stage-06-postharvest-interaction.md) | Partially functional |
| [stage-07-observation-and-alerts.md](stage-07-observation-and-alerts.md) | Partially functional |
| [stage-08-failure-modes-and-recovery.md](stage-08-failure-modes-and-recovery.md) | Fully functional |
| [stage-09-profit-invariants-and-repeatability.md](stage-09-profit-invariants-and-repeatability.md) | Partially functional |

| [findings-and-fixes.md](findings-and-fixes.md) | CF1, CF2, CF3, CF4, CF5, CF6, CF7, CF8 |
| [verification.md](verification.md) | symbol/claim existence, evidence classes, constraints |

## Top findings

1. **CF6 Medium** — `get_value_added_status.expectedRevenueCents` multiplies the register price by lot quantity, but `sell_direct` applies `channelPremiumPct` and `settledLotPriceCents`; the advertised expected revenue is not the realised direct-channel revenue.
2. **CF1 Low** — Prior pack F1 ('repeat build has no idempotence guard') is stale: `ALREADY_INSTALLED` now precedes the ledger post.
3. **CF2 Low** — Prior pack F2 ('sell_direct lien guard keys product') is stale: `lienSaleGuard(..., lot.id)` is now used.

No source, test, catalog, config, `lat.md/` or golden artifact was modified by this audit.

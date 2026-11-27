# Audit pack: freezing (processing-04-freezing-line.md)

Source-only individual-entity readiness audit. All stages share one engine trace; entity specifics are recorded below.

## Verdict

**Overall: Partially functional.** Technical support: Source-present and reachable end to end; highest capacity and yield in the register, with the same caller-proof batch and sale gates as every other line. Economic result: Not demonstrated (no runtime probe); 5,600,000¢ capital and 1,500¢/kg price are register facts, not a proven payback.

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Evidence labels: `source-verified` = current source/doc; `committed-artifact` = dated checked-in evidence; `runtime-probed` = none; `historical` = prior reports. Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Entity parameters (source-verified)

| Field | Value |
|---|---|
| freezing | Blast freezer: capital 5,600,000¢; 300 kg/day raw; labour 6 min/kg; energy 480¢/kg; yield 0.97; shelf life 180 d; grade frozen; input produce (+ aliases); price 1,500¢/kg |
| Derived | source arithmetic: 291 kg finished output at full raw capacity; 180-day shelf life allows spoilage only for lots produced in the first half of a 365-day horizon. |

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

1. **CF6 Medium** — Register-based `expectedRevenueCents` can diverge from the channel-premium-adjusted realised `sell_direct` price.
2. **CF8 Low** — `sell_product` finished-good settlement is hidden by the livestock-only domain filter; produce-only freezing farms rely on `sell_direct` alone (documented, but worth stating explicitly).
3. **CF1 Low** — Prior pack F1 is stale: the `ALREADY_INSTALLED` guard now prevents a duplicate NAV-bearing structure.

No source, test, catalog, config, `lat.md/` or golden artifact was modified by this audit.

# Audit pack: curing (processing-05-curing-line.md)

Source-only individual-entity readiness audit. All stages share one engine trace; entity specifics are recorded below.

## Verdict

**Overall: Partially functional.** Technical support: Source-present and reachable end to end; meat input aliases are broad and the inherited-withdrawal probe is scoped to the consumed lot's own herd. Economic result: Not demonstrated (no runtime probe); 6,800,000¢ capital at 90 kg/day raw and 3,000¢/kg is a register band, not proven profitability.

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Evidence labels: `source-verified` = current source/doc; `committed-artifact` = dated checked-in evidence; `runtime-probed` = none; `historical` = prior reports. Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Entity parameters (source-verified)

| Field | Value |
|---|---|
| curing | Curing and smoking: capital 6,800,000¢; 90 kg/day raw; labour 22 min/kg; energy 540¢/kg; yield 0.72; shelf life 90 d; grade cured; input meat (+ aliases); price 3,000¢/kg |
| Derived | source arithmetic: 65 kg finished output at full raw capacity; 90-day shelf life gives an actionable spoilage window inside a season. |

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

1. **CF6 Medium** — `expectedRevenueCents` in status uses the register price; realised direct-channel revenue is channel-adjusted.
2. **CF7 Low** — The spoilage alert and observation expose counts and enabling tool but not explicit lot age or days-to-expiry; those are only derivable from `producedYearIndex`/`producedDay`/`shelfLifeDays`.
3. **CF2 Low** — Prior pack F2 is stale: the lien guard is keyed by resolved lot id.

No source, test, catalog, config, `lat.md/` or golden artifact was modified by this audit.

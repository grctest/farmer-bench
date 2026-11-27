# Audit pack: canning (processing-03-canning-line.md)

Source-only individual-entity readiness audit. All stages share one engine trace; entity specifics are recorded below.

## Verdict

**Overall: Partially functional.** Technical support: Source-present and reachable end to end; produce input aliases are broad and a postharvest `-GRADED` lot retains its product id, so graded produce can enter the batch. Economic result: Not demonstrated (no runtime probe); 1,200¢/kg on a 0.9-yield, 365-day-life line is a register band, not a proven season result.

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Evidence labels: `source-verified` = current source/doc; `committed-artifact` = dated checked-in evidence; `runtime-probed` = none; `historical` = prior reports. Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Entity parameters (source-verified)

| Field | Value |
|---|---|
| canning | Canning line: capital 3,200,000¢; 240 kg/day raw; labour 14 min/kg; energy 310¢/kg; yield 0.9; shelf life 365 d; grade preserved; input produce (+ aliases); price 1,200¢/kg |
| Derived | source arithmetic: 216 kg finished output at full raw capacity; 365-day shelf life spans the whole horizon, so spoilage may never trigger within one season. |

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

1. **CF7 Low** — 365-day shelf life means `advanceProcessingNight` can never spoil a lot produced in the same horizon; the spoilage alert path is structurally dormant for this line.
2. **CF6 Medium** — Status expected revenue uses the static register price, not the channel-adjusted `sell_direct` settlement price.
3. **CF4 Low** — Prior pack F4 ('status does not publish line profile') is stale: `profiles: PROCESSING_LINES` is published.

No source, test, catalog, config, `lat.md/` or golden artifact was modified by this audit.

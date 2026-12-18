# skid loader bucket (`skid_loader_bucket`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Finding |
|---|---|
| Technical support | The attachment is a distinct catalog machine with its own buy/used/lease, configure, construct-completion, wear, service, repair, lay-up, observation, resale and NAV path. Two live gaps remain: the construct condition gain is a flat 10 points regardless of work performed (Critical), and the loader sub-task/overload/operator-safety gate at work-order activation has no writer (Medium). |
| Economic viability | Not established. Source arithmetic shows a 75,000c used bucket enters NAV at 32,625c (43.5% of price), and no fixed-seed 365-day run was executed, so profitability is **not verifiable**. |

## Persona, seed and scope

- **Persona:** an agent running a 365-day season whose machine asset is the *bucket attachment*, not a construction strategy. It buys/leases the bucket, configures it, binds it to `construct` work, maintains it and resells it.
- **Seed:** `3` (the committed reference-year / fallback lens seed cited in `lat.md/scoring.md`) — recorded for evidence provenance only; **no dispatcher probe was run**, so no runtime result is claimed.
- **Ruleset:** `standard`. **Opening scenario:** the committed opening farm (`src/farmbench/engine/scenario.ts`: 10,000,000c cash, starting fleet, structures at condition 60–80 — a real construct target exists). **Horizon:** 365 days / 4 phases / 1,460 ticks.
- **Scope:** `skid_loader_bucket` only. The base `skid_loader`, structures and contractors appear only where an attachment action depends on them. The three loader attachments are proven distinct catalog/machine records, not caller labels.

## Stage index (one document per prompt section-3 stage)

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity and catalog](01-identity-catalog.md) | Fully functional |
| 2 | [Acquisition and distinctness](02-acquisition-distinctness.md) | Partially functional |
| 3 | [Configuration and mount](03-configuration-mount.md) | Partially functional |
| 4 | [Construction work enabled](04-construction-work-enabled.md) | Partially functional (Critical gate) |
| 5 | [Field conditions and wear](05-field-conditions-wear.md) | Fully functional |
| 6 | [Service, repair and lay-up](06-service-repair-layup.md) | Partially functional |
| 7 | [Observation and alerts](07-observation-alerts.md) | Fully functional |
| 8 | [Resale and NAV](08-resale-nav.md) | Fully functional |
| 9 | [Failure modes and recovery](09-failure-modes-recovery.md) | Fully functional |
| 10 | [Profit, invariants and repeatability](10-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes and paired regression scenarios, plus "Resolved since prior audit".
- [verification.md](verification.md) — evidence classes, sources inspected, probes and limits.

## Findings by severity

Critical 1 · High 0 · Medium 3 · Low 1 · Runtime-probed 0.

Top findings: **SLB-CONSTRUCT-GAIN** (flat 10-point construct gain), **SLB-USED-NAV** (used purchase enters NAV ~56% below price), **SLB-GATES-DEAD** (loader sub-task/overload/operator-safety gates unreachable at activation).

No `bun test`, full check chain, live model provider or fixed-seed dispatcher probe was run. Every claim is labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical** in the stage documents.

Back to top.

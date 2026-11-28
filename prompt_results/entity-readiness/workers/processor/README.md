# Processor counterparty — audit index

**Overall verdict: Partially functional (source-verified).** Technical support: partial — the `COUNTERPARTY.processor` key is real, persisted, pre-seeded and read by `send_to_processing` pricing, but the completed sale never writes standing and the welfare writer has no live caller. Economics: **not verifiable** — no runtime probe was authorized, so no 365-day terminal-state claim is made.

**Audit frame (recorded for all evidence in this folder):** seed `farmbench-audit-052` (fixed), ruleset `standard`, opening `buildStartingState(catalog)` default opening, day 1 morning, horizon 365 days / 1460 phase ticks. No `bun test`, no full check chain, no live model provider, no public-dispatcher probe. Runtime behavior is **not re-probed**; committed artifacts are dated evidence only.

## Stage documents

- [Stage 1 — Identity and catalog](stage-01-identity-and-catalog.md)
- [Stage 2 — Discovery and interaction](stage-02-discovery-and-interaction.md)
- [Stage 3 — Standing and effect](stage-03-standing-and-effect.md)
- [Stage 4 — Spatial and setback interaction](stage-04-spatial-and-setback-interaction.md)
- [Stage 5 — Reputation consequences](stage-05-reputation-consequences.md)
- [Stage 6 — Observation and alerts](stage-06-observation-and-alerts.md)
- [Stage 7 — Failure modes and recovery](stage-07-failure-modes-and-recovery.md)
- [Stage 8 — Profit, invariants and repeatability](stage-08-profit-invariants-and-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification ledger](verification.md)

## Top current findings (source-verified against current `src/`)

| ID | Severity | Finding |
|---|---|---|
| P-02 | High | `send_to_processing` reads processor standing but its success branch never records the sale against the processor key |
| P-04 | High | `recordWelfareReputation` still has no live caller (only its definition), so welfare findings never move processor standing |
| P-03 | Medium | Processor outlet prices with the price multiplier but never applies a term multiplier; the generic `reputationTermsMultiplier` now has other live callers |
| P-01 | Low | `COUNTERPARTY.processor` is one global key, not a per-processor catalog id |
| P-05 | Low | Observation exposes the counterparty slice and reputation-adjusted saleable quotes, but not the exact live multiplier `send_to_processing` applies |

## Now-fixed since the prior (stale) audit

- **Processor standing is no longer write-only in the codebase:** `reputation.ts#recordProcessorStanding` was added and has a live writer in `tools/registry/programs.ts#...` ecosystem-permanence clawback (`recordProcessorStanding(next, -standingHit, ...)` near `:990`), with `buyerStandingBefore/After` exposed. [source-verified]
- **`recordWelfareReputation` is internally wired** to the processor key through `recordProcessorStanding` (`reputation.ts:325-338`) instead of an orphan `adjustReputation`. The external call-site gap (P-04) remains. [source-verified]
- **`reputationTermsMultiplier` now has live callers** (`buyer-standing.ts:115`, `elevator.ts:1193`, `consultation.ts:524`, `tools/registry/logistics.ts:1929`); the earlier "published but unused" claim is resolved generically, though not at the processor outlet (P-03). [source-verified]
- **Cross-cutting:** `buyer-standing.ts#regulatorComplianceFactor` now folds regulator standing into every priced buyer multiplier — relevant to the regulator entity, not claimed here. [source-verified]

## Evidence labels used

`source-verified` = read directly from current `src/`; `committed-artifact` = dated CHANGELOG/lat documentation; `runtime-probed` = none in this audit; `historical` = prior stale report retained only as a lead. No claim in this folder asserts runtime success.

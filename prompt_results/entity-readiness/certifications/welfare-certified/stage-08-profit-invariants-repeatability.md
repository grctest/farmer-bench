# Stage 8 — Profit, invariants and repeatability (`welfare_certified` re-run)

**Stage verdict:** Not verifiable at runtime — invariants and fee arithmetic source-verified; no paired season or terminal-state run.

**Persona / evidence record.** Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Complete trace (tool → handler → engine → settlement)

| Gate | Current reality | Evidence class |
|---|---|---|
| Exposed | Fee and premium effects reachable by public tools; no entity-specific profit tool. | source-verified |
| Reachable | Cash gate and 365-day horizon bound the enrolment/receipt cycle. | source-verified |
| Executed | Not re-probed: no fixed-seed dispatcher or 365-day run was authorized in this re-run. | source-verified |
| Effective | Fee = 1,500¢/acre × acres (`certifications.ts:706-708`); premium = 8% before proration (`:258-263`). | source-verified |
| Observable | NAV published at `observe.ts:2902-2904`; certification assets/liabilities scored at `scoring.ts:632`. | source-verified |
| Settled | Fee debits marketing/credits cash; fines debit fines/credit cash or payables (`certifications.ts:158-174,510-574`). | source-verified |
| Repeatable | `runTick` validates `assertStateInvariants` (`tick.ts:102-104`); application/record invariants at `invariants-extra.ts:804-854`. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Fee arithmetic | `certifications.ts:706-708` | source-verified | Reproduces |
| Invariants cover applications/records | `invariants-extra.ts:804-854` | source-verified | Reproduces |
| Status persists across tick/year | `certifications.ts:69-130; scoring.ts:632` | source-verified | Structurally supported; not executed |
| Entity profitability | `none` | source-verified | Not established — no paired run |

## Analysis

Technical support and economics are reported separately. UNREACHABLE in a fresh 365-day run: transition_years 1 → certifiedAt = start+365, and days 1–365 all satisfy `certificationUnreachableThisRun:175-181`. This contradicts the prompt's "in-year reachable" guardrail. Source-only arithmetic cannot establish that a seed reaches a certified sale with complete records, that the premium repays the fee and compliance work, or that a 365-day run reaches terminal state without harness faults.

## Findings carried by this stage

CER-01, CER-02, CER-09

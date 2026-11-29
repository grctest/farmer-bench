# Stage 8 — Profit, invariants and repeatability (`parasitic_wasp` re-run)

**Stage verdict:** Not verifiable at runtime — invariants and price arithmetic source-verified; no paired season or terminal-state run.

**Persona / evidence record.** Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Complete trace (tool → handler → engine → settlement)

| Gate | Current reality | Evidence class |
|---|---|---|
| Exposed | Cost and quality effects are reachable via public tools; no profit-status tool is entity-specific. | source-verified |
| Reachable | Cash gate and 365-day horizon bound one release cycle on the opening field. | source-verified |
| Executed | Not re-probed: no fixed-seed dispatcher or 365-day run was authorized in this re-run. | source-verified |
| Effective | Source arithmetic: 40 acres × 2,600¢/acre = 104,000¢; suppression max(0.4, 1−0.40) = 0.600. | source-verified |
| Observable | `buildObservation.finance.navCents` reports NAV (`observe.ts:2902-2904`). | source-verified |
| Settled | Ledger debit posts once per release; `accountBalanceCents` recomputes cash (`beneficials.ts:174-203`). | source-verified |
| Repeatable | `runTick` validates `assertStateInvariants` each tick (`tick.ts:102-104`); beneficial ids/cap checked at `invariants-extra.ts:402-429`. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Release cost arithmetic | `beneficials.ts:157-160; parcels.json:8-16` | source-verified + committed-artifact | Reproduces |
| Suppression arithmetic | `beneficials.ts:345-368` | source-verified | Reproduces |
| Invariants cover releases | `invariants-extra.ts:402-429` | source-verified | Reproduces |
| Second-season persistence | `beneficials.ts:82-87,189; tick.ts:80-106` | source-verified | Structurally supported; not executed |
| Entity profitability | `none` | source-verified | Not established — no paired run |

## Analysis

Technical support and economics are reported separately. Source-only arithmetic cannot establish that a seed reaches the release window, that the harvest quality gain repays 40 acres × 2,600¢/acre = 104,000¢, or that a 365-day run reaches terminal state without harness faults. Neither generic reference profitability nor one seed establishes entity profitability.

## Findings carried by this stage

BEN-01, BEN-02, BEN-10

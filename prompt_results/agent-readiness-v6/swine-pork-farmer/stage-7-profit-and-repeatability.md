# Stage 7 — Profit and repeatability

Audit frame: `--seed 1` (recorded, not executed) · `standard` · `herd` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Not verifiable** (economics); technical support seen as source-verified above.

## Scope

Settle feed, housing, health, processing and sale costs once; NAV includes herd, inventory, structures, receivables and liabilities; repeat a grow-out/cycle and test rejection/rollback paths through day 365.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All settlement and read tools registered. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Pass |
| Reachable | Rejection paths verified by source (guards precede mutation). | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Pass |
| Executed | Handler → engine mutation → ledger paths traced for sale/feed/health. | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Pass |
| Effective | NAV buckets include livestock, inventory, structures and receivables. | `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified | Pass |
| Observable / recoverable | Detailed NAV exposed via read tool. | `src/farmbench/engine/state/nav.ts#detailedNavSync` | source-verified | Pass |
| Settled / durable | Invariants asserted after mutations/ticks. | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `invariants-livestock.ts#assertLivestock` | source-verified | Pass |
| Repeatable / economical | **No fixed-seed 365-day run executed**; persona profitability not measured. F13-01 remains an advisory-only FCR helper. | README.md; `calibrated-livestock.ts#feedForGainKg` | committed-artifact / source-verified | Not verifiable |

## Complete trace

- **Public tool / action and schema:** sale, feed, health, processing and NAV read tools (see stages 2–6).
- **Registration / availability predicate:** all in `TOOL_REGISTRY`; gated by active domains.
- **Handler:** settlement handlers post balanced ledger entries.
- **Engine mutation:** cash, receivables, inventory and herd value persisted.
- **Scheduler / Night caller:** Night settlement advances processing and livestock systems.
- **Persisted state / invariants:** snapshots survive next tick/phase/year boundary by construction; no runtime confirmation.
- **Observation / alert:** terminal observation includes NAV breakdown.
- **Ledger / NAV / settlement:** `scoreFarmRun`/`computeDetailedNav` include relevant buckets; exactly-once posting by construction.

## Positive path (proposed, not executed)

Fixed-seed run: buy swine, feed to processor weight across one season, cure and sell, assert positive NAV and no invariant fault through day 365.

## Negative / guard path (proposed, not executed)

Repeat the sale twice and assert the second is rejected with unchanged cash/ledger.

## Findings touching this stage

- **F13-01 (Low)** — FCR helper advisory-only; feed-conversion economics cannot be validated from published helper.

## Evidence caveat

Source-only at `b170effb`. No dispatcher run; terminal state, invariants and profitability **not runtime-probed**. Generic reference profitability is not assumed to prove persona profitability.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`. Historical stage analysis above is retained; no runtime probe was run.

# Stage 7 — Profit and repeatability

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Not verifiable** (economics); technical support partially functional (F14-04, F14-07).

## Scope

Reconcile pond capital, stocking, care, harvest and sale postings; include structure and fish lot in both NAV bases; test restocking and a second bounded cycle through day 365. Separate technical support from provisional-price viability.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All build/stock/care/harvest/sale/NAV tools registered. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Pass |
| Reachable | Pond domain activates from pond presence; optional seams validated. | `src/farmbench/engine/active-domains.ts#activeDomains`; `state/invariants-extra.ts#assertExpansionState` | source-verified | Pass |
| Executed | Handler→engine→ledger chain verified for all stages. | `animal-enterprises.ts#sellFish` / `#harvestFishPond` | source-verified | Partial |
| Effective | Cash posts once; but sale lot selection (F14-04) and maturity gate (F14-07) are defective. | `findings-and-fixes.md` | source-verified | Partial |
| Observable / recoverable | Observation and status tools expose pond state and notices. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Structures and inventory in both NAV bases; no runtime confirmation. | `src/farmbench/engine/scoring.ts#computeDetailedNav`; `state/nav.ts#detailedNavSync` | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; **no fixed-seed 365-day run**, so profitability not verified. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** see stages 1–6.
- **Registration / availability predicate:** pond domain optional/activated.
- **Handler:** verified per stage.
- **Engine mutation:** capital, costs, lot and cash mutations traced.
- **Scheduler / Night caller:** canonical tick owns growth; harvest work orders via scheduler.
- **Persisted state / invariants:** expansion invariants after mutation/tick.
- **Observation / alert:** pond notices and NAV read tools.
- **Ledger / NAV / settlement:** catalog provisional fish price; structure and fish lot in NAV.

## Positive path (proposed, not executed)

Fixed-seed run: build, stock, grow 120 days, harvest with active order, sell; assert positive pond margin and both NAV bases include structure and fish lot.

## Negative / guard path (proposed, not executed)

Restock/harvest twice and assert the second call is rejected with unchanged cash/inventory.

## Findings touching this stage

- **F14-04 (Medium)**, **F14-07 (Low)** — source-verified.

## Evidence caveat

Source-only at `b170effb`; no dispatcher run, terminal state/invariants/profitability **not runtime-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/animal-enterprises.ts#sellFish`, `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`, `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`. Historical stage analysis above is retained; no runtime probe was run.

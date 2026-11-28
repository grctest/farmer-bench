# Stage 7 — Profit and repeatability

Stage verdict: **Not verifiable**. Evidence: **source-verified** (no runtime probe).

## Scope

Reconcile pond capital, stocking, care, harvest and sale postings; include structure and fish lot in both NAV bases; restock after harvest and repeat the bounded cycle through day 365.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Source supports build/stock/harvest/sale postings. | source-verified |
| Reachable | Postings gated on real pond and lot state. | source-verified |
| Executed | `postLedgerEntry` in handlers/Night systems. | source-verified |
| Effective | Catalog provisional price and mortality math are live. | source-verified |
| Observable/recoverable | Pond status and NAV breakdown observable. | source-verified |
| Settled/durable | `assertExpansionState` and state invariants at commit/tick. | source-verified |
| Repeatable/economical | Second cycle proposed but not re-probed; no persona margin measured. | source-verified |

## Complete trace

- **Public tool / action and schema:** pond build/stock/care/harvest/sale tools.
- **Registration and availability predicate:** Aquaculture domain activation from pond presence.
- **Handler:** `buildFishPond`/`stockFishPond`/`harvestFishPond`/`sellFish` post ledger entries once.
- **Engine mutation:** `advanceAquacultureNight` advances growth in canonical tick.
- **Scheduler / Night caller:** Canonical `aquaculture` system and scheduler work orders.
- **Persisted state and invariants:** `assertExpansionState`, `assertStateInvariants` hold across ticks/year boundary.
- **Observation / alert:** `buildObservation` and pond status disclose state.
- **Ledger / NAV / settlement:** Structures and inventory in both NAV bases via `computeDetailedNav`/`detailedNavSync`.

Exact source symbols: src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#scoreFarmRun / #computeDetailedNav; src/farmbench/engine/state/nav.ts#detailedNavSync; src/farmbench/engine/state/invariants-extra.ts#assertExpansionState.

## Positive path

Build → stock → grow 120 days → harvest → sell → restock; assert one cash posting per sale and both NAV bases include structure and fish lot.

## Negative / guard path

Replay a sale or harvest; assert idempotent settlement, unique lot ids and unchanged ledger.

## Findings raised in this stage

None; economic viability is not verifiable from source alone. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; no fixed-seed pond-cycle margin measured. Runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).

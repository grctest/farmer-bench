# Stage 7 — Profit and repeatability

Stage verdict: **Not verifiable**. Evidence: **source-verified** (no runtime probe).

## Scope

Settle feed, housing, health, processing and sale costs once; include herd, inventory, structures, receivables and liabilities in NAV; repeat a grow-out or equivalent cycle and test rejection/rollback through day 365.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Source supports all settlement outlets. | source-verified |
| Reachable | Postings gated on real handler state. | source-verified |
| Executed | Ledger postings run in handlers/Night systems. | source-verified |
| Effective | `scoreFarmRun`/`computeDetailedNav` consume persisted truth. | source-verified |
| Observable/recoverable | `get_nav_breakdown` and observations disclose state. | source-verified |
| Settled/durable | `assertStateInvariants`/`assertLivestock` at commit/tick. | source-verified |
| Repeatable/economical | Single gate postings are idempotent; no persona margin re-measured on a fixed seed. | source-verified |

## Complete trace

- **Public tool / action and schema:** settlement reads via `sell_product`/`collect`/processing tools.
- **Registration and availability predicate:** Market/Night domains.
- **Handler:** `postLedgerEntry` credits cash/receivables once per sale.
- **Engine mutation:** `createFinanceSystem`/Night sweeps settle obligations and receivables.
- **Scheduler / Night caller:** `advanceProcessingNight`, finance Night sweeps.
- **Persisted state and invariants:** Safe-integer quantities; `assertStateInvariants` and `assertLivestock`.
- **Observation / alert:** NAV and cash readouts.
- **Ledger / NAV / settlement:** Herd, inventory, structures, receivables, liabilities in NAV; caller-trusted economics excluded.

Exact source symbols: src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#scoreFarmRun / #computeDetailedNav; src/farmbench/engine/finance-system.ts#createFinanceSystem; src/farmbench/engine/state/invariants.ts#assertStateInvariants; src/farmbench/engine/state/invariants-livestock.ts#assertLivestock.

## Positive path

Repeat a grow-out cycle; assert NAV includes herd, inventory, structures and receivables with no duplicate posting.

## Negative / guard path

Replay a sale or use a caller-supplied price; assert idempotent settlement and rejection with unchanged ledger.

## Findings raised in this stage

None; economic viability is not verifiable from source alone. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; no fixed-seed 365-day margin measured. Runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).

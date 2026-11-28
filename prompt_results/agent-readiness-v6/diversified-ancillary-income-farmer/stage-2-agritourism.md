# Stage 2 — Agritourism

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`offer_agritourism`; seasonal offering IDs, daily headcount, active non-crop policy above 20 heads, labour postings, standing-scaled gross, duplicate events and rejection recovery.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `offer_agritourism` registered once. | source-verified |
| Reachable | Offering catalog and active non-crop policy gates. | source-verified |
| Executed | `hostAgritourism` posts revenue and labour entries. | source-verified |
| Effective | `policyActive` gates events above 20 heads; gross scaled by standing. | source-verified |
| Observable/recoverable | Duplicate/uninsured events give specific codes. | source-verified |
| Settled/durable | Revenue/labour post once per event. | source-verified |
| Repeatable/economical | Duplicate offering rejection; new season cycle works. | source-verified |

## Complete trace

- **Public tool / action and schema:** `offer_agritourism`.
- **Registration and availability predicate:** `diversificationToolEntries`; `AGRITOURISM_OFFERINGS` catalog and `policyActive`.
- **Handler:** `hostAgritourism` writes event and posts balanced revenue/labour ledger entries.
- **Engine mutation:** Event record persists; cash and labour posted.
- **Scheduler / Night caller:** None; synchronous.
- **Persisted state and invariants:** `assertDiversifiedState` bounds events.
- **Observation / alert:** Offering and coverage requirements observable.
- **Ledger / NAV / settlement:** Gross and labour post once; standing-scaled.

Exact source symbols: src/farmbench/engine/diversified-enterprises.ts#hostAgritourism / #AGRITOURISM_OFFERINGS; src/farmbench/engine/non-crop-insurance.ts#policyActive.

## Positive path

Host a covered seasonal offering; assert revenue and labour post once and headcount gates honored.

## Negative / guard path

Host >20 heads without an active policy; assert specific rejection with unchanged ledger.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).

# Stage 2 — Agritourism

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`offer_agritourism`; seasonal offering IDs, daily headcount, active non-crop policy above 20 heads, labour postings, standing-scaled gross, duplicate events, rejection recovery.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | One registration with offering/heads/date args. | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (`offer_agritourism`); `engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS` | source-verified | Pass |
| Reachable | Requires published offering, in-season date, policy active above 20 heads. | `diversified-enterprises.ts#hostAgritourism`; `non-crop-insurance.ts#policyActive` | source-verified | Pass |
| Executed | Handler posts balanced revenue and labour entries; event record persisted. | `diversified-enterprises.ts#hostAgritourism`; `ledger.ts#postLedgerEntry` | source-verified | Pass |
| Effective | Standing-scaled gross and labour cost change cash and state, not just a label. | `diversified-enterprises.ts#hostAgritourism` | source-verified | Pass |
| Observable / recoverable | Denied coverage or duplicate event returns typed rejection with enabling tool. | `diversification.ts` handler | source-verified | Pass |
| Settled / durable | Cash/labour postings once; events persist. | `state/invariants-extra.ts#assertDiversifiedState` | source-verified | Pass |
| Repeatable / economical | Multiple offerings structurally available; margin not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `offer_agritourism` (offeringId, heads, day).
- **Registration / availability predicate:** season, headcount, policy gate.
- **Handler:** `hostAgritourism` posts revenue/labour and records event.
- **Engine mutation:** diversified events and ledger/cash persisted.
- **Scheduler / Night caller:** none (synchronous offering).
- **Persisted state / invariants:** event records bounded.
- **Observation / alert:** specific rejection codes.
- **Ledger / NAV / settlement:** revenue/labour posted once.

## Positive path

Host an in-season offering with active coverage above 20 heads; assert cash and labour postings.

## Negative / guard path

Host without coverage or duplicate the event; assert typed rejection with unchanged cash.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`. Historical stage analysis above is retained; no runtime probe was run.

# Stage 11 — Failure modes

The cash mint, double-sale and settlement-ticket failures are genuinely guarded. The unsafe/untraceable acceptance, replayed standing gain and capacity breach are not.

Baseline: seed 1 / standard / opening `standard` / 365 days, source-only, runtime not re-probed.

## Evidence matrix

| Named failure | Evidence class | Source symbol | Result |
|---|---|---|---|
| Cash mint from donation | source-verified | Product branch `tools/registry/community.ts:587-619` has no ledger call; cash branch `:640-646` debits real cash via `postLedgerEntry` (`ledger.ts:132-159`); balance check `:155-158` | **Guarded** |
| Double-sale of same lot | source-verified | Inventory debit in `community.ts:449-457` and `:587-602`; session state is single-threaded; no ticket reuse (`elevator.ts:755` callers only sale paths) | **Guarded** (no cross-tool atomic lock, but sequential debit) |
| Unsafe / untraceable lot accepted | source-verified | `donate` never calls `food-safety.ts:42/119/297/378` or `community.ts:214` | **Not guarded** (FB-01) |
| Replayed standing gain | source-verified | Dispatcher idempotency `dispatcher.ts:774-793` hashes args+phase+day; varying `quantity`/`amount` or changing phase yields a new key; no donation-id seam | **Not guarded** (FB-04) |
| Capacity breach | source-verified | No intake cap/window anywhere in `community.ts:547-667` or state seams | **Not guarded** (FB-05) |
| Guard paths fail safely | source-verified | Early returns preserve original `state` (`community.ts:561-586`, `:626-639`); batch rollback `runner/session-snapshot.ts:28/87/135`; no silent standing reset on rejection | Pass for existing guards |
| Recovery actionable | source-verified | `respond_to_complaint` (`community.ts:850-933`) restores standing for complaints; no donation-specific recovery tool | Partial (FB-07) |

## Full operational trace

- **Public tool / action + exact schema.** `donate`, `trade_with_neighbour`, `respond_to_complaint` (`community.ts:850-933`), `get_food_safety_status`.
- **Registration / availability predicate.** All community tools registered once (`registry.ts:182`, `:432-441`), phase `M/A/E` mutations.
- **Handler.** `donate` rejection codes are `UNKNOWN_NEIGHBOUR`, `INSUFFICIENT_INVENTORY`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`; none for safety/capacity/duplicate.
- **Engine mutation.** No mutation on rejection paths; accepted paths mutate inventory/standing/reputation as above.
- **Scheduler / Night caller.** None for donation failures.
- **Persisted state + invariants.** Standing/score bounds hold; no record to reject a replay.
- **Observation / alert.** Complaint recovery is alerted (`community.ts:974-1005`); donation failures produce only a rejection envelope (`dispatcher.ts` result codes).
- **Ledger / NAV settlement.** No cash mint; standing NAV credit repeats on replay.
- **Exact source symbols / evidence class.** All **source-verified**; no runtime probe was performed, so "guarded" means source-verified guard presence, not runtime proof.

## Seven gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partial | Schema gap (FB-02) |
| Reachable | Pass | Guard paths reachable on bad args |
| Executed | Pass | Rejections route to real handler and return without mutation |
| Effective | **Fail** | Three named failures unguarded (FB-01/04/05) |
| Observable + recoverable | Partial | Generic rejection codes; no donation recovery (FB-07) |
| Settled + durable | Partial | No cash mint; replayed NAV credit persists |
| Repeatable + economical | **Fail** | Replay and capacity failures break repeatability |

Findings: **FB-01 (High)**, **FB-04 (Medium)**, **FB-05 (Medium)**, **FB-03 (High)**.

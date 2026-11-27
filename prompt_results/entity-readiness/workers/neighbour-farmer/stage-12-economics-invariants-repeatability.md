# Stage 12 — Economics, invariants and repeatability

This stage reconciles the neighbour loop into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`, and states what can and cannot be concluded without a runtime probe.

## Evidence matrix

| Material claim | Mechanism | Source symbol | Evidence class |
|---|---|---|---|
| Trades, donations and complaint mitigation post balanced entries once | `applyCashLedger` → `postLedgerEntry` (debit=credit check) | `tools/registry/community.ts#applyCashLedger:68`, `engine/ledger.ts#postLedgerEntry:132` | source-verified |
| Standing carries a signed NAV adjustment | `standingCents` computed per neighbour and added to environmental quality | `engine/scoring.ts#standingCents:366`, `#environmentalQualityBreakdown:421` | source-verified |
| Neighbour standing/complaints survive ticks and year boundary | `adjustNeighbourStanding` persists standing + interaction date; `assertStateInvariants` re-validates | `engine/community.ts#adjustNeighbourStanding:300`, `engine/state/invariants-community.ts` | source-verified |
| Fractional quantity breaks the safe-integer inventory invariant | `trade_with_neighbour`/`donate` accept fractional `quantity`; invariant requires safe integer | `tools/registry/community.ts#trade_with_neighbour:348`, `engine/state/invariants.ts#assertNonNegative:855` | source-verified (defect) |
| Caller-chosen lend fee mints cash and inflates NAV | `share_equipment` posts arbitrary `feeCents` to `custom_work` income | `tools/registry/community.ts#share_equipment:516`, `engine/ledger.ts#postLedgerEntry:132` | source-verified (defect) |
| Second season durability / profitability | not probed; no dispatcher run authorized | n/a | not re-probed |

## Full trace

**Public tool/action and exact schema.** The economic loop is driven by `trade_with_neighbour` (action/neighbourId/product/quantity), `share_equipment` (neighbourId/feeCents/mode), `donate` (neighbourId/amountCents or product/quantity), `file_complaint` (neighbourId/kind/magnitude) and `respond_to_complaint` (complaintId/kind). All are phase `M/A/E`; validation uses the broad generated schema.

**Registration/availability predicate.** Single registrations in `communityToolEntries`; no availability predicate. Dispatcher idempotency (`invokeTool`, `runner/dispatcher.ts#invokeTool:798`) keys on name+args+phase+round+optional callId, so a replayed identical call cannot double-post.

**Handler and engine mutation.** Every cash effect goes through `applyCashLedger` → `postLedgerEntry`, which rejects unbalanced postings but does not validate the economic source of income. Trade amounts are engine-derived; donation amounts are debits; `share_equipment` lend fee is caller-derived (NF-01). Standing deltas are bounded by `clampStanding`.

**Scheduler/Night caller.** Night `applyCommunityComplaintEvents` modifies standing and complaints between days; NPC tick advances NPC NAV/cash when the arena is seeded. No Night path settles neighbour trade cash.

**Persisted state and invariants.** `assertStateInvariants` (`engine/state/invariants.ts`) checks cash and inventory quantity/value as non-negative safe integers; `invariants-community.ts` checks neighbour standing 0–100, complaints >=0, unique ids; `invariants-advanced-systems.ts` checks competitor state when present. Snapshots and scoring re-run these checks on trusted reads (code-quality-improvements.md).

**Observation/alert.** Results disclose price/amount/standing deltas; `get_community`, `get_reputation` and observation expose standing, band and complaints.

**Ledger/NAV settlement.** `scoreFarmRun` reads ledger balances and `standingCents` (`scoring.ts`), so neighbour conduct is scored without being an asset. No receivables are created for neighbour trades.

**Reconciliation arithmetic (source-only).** With seed 1 / standard / 365 days, a single sell at standing 50 posts `other_income = round(base_price × 1.000 × quantity)` and cash equal to that; a standing drop to 15 changes the multiplier to 0.965. These are source-derived identities, not observed run results. The committed reference baseline (`README.md`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`) is a `committed-artifact`: it records scripted-driver NAVs and profitability flags, not this neighbour relationship, and is not proof of today's behaviour.

**Repeatability.** No second-season run was performed. No dispatcher probes, no `bun test`, no live provider. The 365-day horizon and clock persistence are source-verified (e.g., `clock.ts`, `tick.ts`), but "a fixed-seed run reaches terminal state without harness faults" is **not** verified here — in fact NF-02 supplies a source-derived path to a next-tick invariant fault.

## Stage verdict

**Partially functional / economics not verifiable.** The settlement and scoring mechanics are wired and source-verified, but one caller path mints cash (NF-01), one breaks the inventory invariant (NF-02), and no fixed-seed run was probed. Neither generic reference profitability nor one seed can establish neighbour profitability.

Gates: Exposed pass; Reachable pass; Executed pass (with NF-02); Effective partial; Observable pass; Settled partial (NF-01); Repeatable **not probed / at risk**.

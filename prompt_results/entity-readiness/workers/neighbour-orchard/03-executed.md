# Gate 3 — Executed (standing & effect)

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

**Stakeholder stage 3** (Standing and effect) is covered here.

## Evidence matrix

| Check | Evidence (current source) | Class |
|---|---|---|
| Dispatcher validation/normalization route to real handlers | `runner/dispatcher.ts#invokeToolCore` (~1084) → `#1361` `normalizeToolArgKeys` → `#1362` `validateToolArgs` → handler invoke; `tools/tool-codes.ts#classifyToolError` separates agent input from harness faults | source-verified |
| `DEFAULT_REPUTATION_SCORE = 50`, band, price/terms multipliers | `reputation.ts#65`, `#93`–`#100`, `#103`–`#111`; neutral 50 → price 1.000, terms 1.000; bounds 0..100 via `#clampScore` (~529–535) | source-verified |
| `adjustReputation` persists and clamps | `reputation.ts#196–249`: writes `state.reputation.counterparties[id]` with clamped score, last-update clock and reason; deterministic, caller cannot pass a score | source-verified |
| `recordCommunityReputation` writes the right key | `reputation.ts#444–458` → `adjustReputation(state, 'neighbour:'+neighbourId, ...)`; both `community.ts#mirrorNeighbourReputation` (~771–786) and `tools/registry/community.ts#mirrorNeighbourStanding` (~162–174) pass the raw id, so the key is `neighbour:neighbour-orchard` | source-verified |
| Standing actually changes price/terms for this stakeholder | `tools/registry/community.ts#neighbourPriceCents` (~176–186) uses `communityTermsMultiplier` on buys and `communityStandingMultiplier` on sells; both are pure functions of `neighbour.standing` (`community.ts#144–155`); the bushel sell branch applies the standing multiplier to the grade-adjusted quote (~1030–1036) | source-verified (committed-artifact formulas) |
| Idempotency of trade/complaint paths | Trade settlement posts once via `sellSpotLot`/`applyCashLedger` with deterministic ids; `file_complaint` uses `complaintRecordId` and `findComplaintRecord` replay guard (registry ~1648–1659); `deriveDonationTransferId` for gifts (`community.ts#265–270`) | source-verified |
| Lend/return loop idempotency FAILS | `share_equipment` loan id uses `loans.length + 1` (~1246) so repeats get unique ids; only duplicate *open* loans are rejected (`invariants-community.ts#174–187`); each lend pays `feeCents` and each non-overdue return grants +5 standing → repeatable mint. **`NO-M1` (Critical)** | source-verified |
| Borrow executes a charge but no delivery | `share_equipment` `direction='borrow'` debits cash and appends a borrow loan, but only `lend` stamps `onLoanTo`; no machine is added. **`NO-M2` (High)** | source-verified |
| Night systems run and validate | `engine/tick.ts#runTick` (~83–119) advances phase, runs the system set and calls `assertStateInvariants` each tick; `finance-system.ts#createFinanceSystem` (~159) calls `communityComplaintsNight` | source-verified |

## Complete trace (one representative loop each)

**Trade (standing → price):**
- **Public tool/action and schema:** `trade_with_neighbour`, action `sell`/`buy`, `neighbourId`, `product`, `quantity` (aliases in `input-schema-fallbacks.ts#63–73`).
- **Registration/availability:** `communityToolEntries` order 85, domain `community`, phase `M/A/E`, no state gate.
- **Handler:** `tools/registry/community.ts#trade_with_neighbour` (~887–1161); reads `findNeighbour(state, neighbourId).standing` (~891, ~924), `communityStandingMultiplier` (~1034), and calls `mirrorNeighbourStanding` on success (~969, ~1144).
- **Engine mutation:** cash/inventory move via `sellSpotLot` or `applyCashLedger`; neighbour standing +1 (buy) / +2 (sell) and mirrored reputation via `recordCommunityReputation`.
- **Scheduler/Night caller:** none (synchronous tool mutation); standing read again by later trades and by Night NAV.
- **Persisted state and invariants:** `state.inventory`, `state.finance.cashCents` via ledger, `state.neighbours[].standing`, `state.reputation.counterparties['neighbour:neighbour-orchard']`; `assertNonNegative`, `assertLedger`, `assertCommunity`, `assertReputation`.
- **Observation/alert:** `get_community`/`get_reputation`; rejection codes `UNKNOWN_NEIGHBOUR`, `INVALID_COUNTERPARTY`, `INSUFFICIENT_FUNDS`, `INSUFFICIENT_INVENTORY`, `saleBlock.code` with enabling tools.
- **Ledger/NAV settlement:** double-entry via `#applyCashLedger` (~188–212); standing priced by `scoring.ts#environmentalQualityBreakdown` (~629–653).
- **Exact source symbol:** `tools/registry/community.ts#trade_with_neighbour`; **source-verified**.

**Lend/return (fails):**
- **Public tool/action:** `share_equipment` (`neighbourId`, `machineId`, `direction=lend|borrow`, `feeCents` ignored) and `return_equipment` (`loanId`/`machineId`/`neighbourId`), both M/A/E.
- **Handler:** `tools/registry/community.ts#share_equipment` (~1172–1287), `#return_equipment` (~1298–1380).
- **Engine mutation:** cash posted as `custom_work` income/charge; `onLoanTo` stamped for lend only; loan row persisted with `loans.length+1` id; return clears marker and grants +5 standing.
- **Idempotency:** loan id is not stable per machine/day; invariant rejects only duplicate *open* loans → a returned machine can be lent again, minting `feeCents` and +5 standing each cycle (**NO-M1**); borrow pays with no machine delivered (**NO-M2**).
- **Persisted state:** `state.extendedSystems.communityEquipmentLoans`, `state.machinery.machines[].onLoanTo`, `state.reputation`; validated by `assertCommunityEquipmentLoans` (which permits the cycle).
- **Exact source symbol:** as cited; **source-verified**.

## Assessment

**Partial — not fully functional.** The dispatcher path, standing persistence and trade/complaint mutations are real and source-verified. The shared-equipment loop breaks the execution gate: idempotency does not bound repeated lend/return, and borrowing charges without delivery. See `NO-M1` (Critical) and `NO-M2` (High) in [findings-and-fixes.md](findings-and-fixes.md). No runtime probe was performed; the impossibility of a bounded lend/return loop is derived from source, not from an observed run.

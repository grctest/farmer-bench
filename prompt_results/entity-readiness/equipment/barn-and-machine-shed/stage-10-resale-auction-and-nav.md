# Stage 10 — Resale, auction and NAV

**Verdict: Partially functional.** `sell_structure` is live, provider-visible, ignores caller price labels, posts one balanced entry and removes the structure. It prices with its own inline helper rather than the prompt-named `resaleValueAtCondition`/`auctionRealisedGrossCents` (which are typed to machines), allows a caller-supplied `transportCents`, and prices a storm-damaged structure below a sound one only because condition is read from state. `scoreFarmRun` counts structures, but repair can inflate the basis before sale (BMS-02).

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `sell_structure` registered once, domain `machinery`, phase `M/A/E`, generated schema. |
| Reachable | Pass | Available with any structure present; `PRECONDITION_FAILED` for inventory/work orders. |
| Executed | Pass | Dispatcher routes to real handler. |
| Effective | Partial | Price from state condition/basis, but ad-hoc helper and caller transport. |
| Observable + recoverable | Pass | UNKNOWN_STRUCTURE / PRECONDITION_FAILED / VALIDATION_ERROR specific; `ignoredArgs` echoes price labels. |
| Settled + durable | Pass | One cash/structures/gain-or-loss posting; asset removed. |
| Repeatable + economical | Fail | No reacquisition (BMS-06); repair-basis inflation (BMS-02) distorts terminal NAV. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| `resaleValueAtCondition` is a live caller of structure sale | source-verified | `engine/machinery.ts#resaleValueAtCondition:266-278` (takes `MachineState`); callers at `:310,611,622` (machines only) | **Fail for structures** — sale uses `tools/registry/structures.ts#structureSaleGrossCents:45-56` |
| `auctionRealisedGrossCents` is a live caller of structure sale | source-verified | `engine/machinery.ts#auctionRealisedGrossCents:1195-1248`; callers in `tools/registry/quotes.ts:431`, `tools/registry/machinery-auction.ts:180` | **Fail for structures** — sale uses `auctionSettlement` only (`tools/registry/structures.ts:106`) |
| Price from source truth, not caller label | source-verified | `IGNORED_STRUCTURE_PRICE_ARGS` `tools/registry/structures.ts:9-19`; `ignoredArgs` echoed `:102-104`,`:189` | Confirmed for price labels; `transportCents` is honoured from caller (`:108`) |
| Cash and NAV post once | source-verified | `postLedgerEntry` `tools/registry/structures.ts:155-163`, cash recomputed `:172-175`; idempotency `runner/dispatcher.ts:775` | Confirmed |
| Storm-damaged/flooded structure worth less than sound one | source-verified | `structureSaleGrossCents:51-55` uses condition; damage writes condition/resale `engine/infrastructure-assets.ts:381-402,498-512` | Confirmed |
| Disposal removes structure and stored equipment | source-verified | `tools/registry/structures.ts:164-166`; `structureInUse:22-42` | Partial — removes structure only; stored machines/herds not evicted (BMS-08) |
| `scoreFarmRun` counts both assets and clearances | source-verified | `engine/scoring.ts#rawNavSums:465-468`; `#scoreFarmRun:813`; `#environmentalQualityBreakdown:311-319` | Confirmed for asset value; no separate "capacity clearance" bucket exists |

## Full trace

- **Public tool/action + exact schema.** `sell_structure` — domain `machinery`, action `sell_structure`, phase `M/A/E`; generated closed provider schema keyed `sell_structure` = `action`, `structureId` (`tools/input-schema-fallbacks.json`); handler also accepts `structure_id` and `transportCents` via broad dispatch validation (`tools/registry.ts:411-427`, `runner/tool-validation.ts:54`).
- **Registration/availability predicate.** `structuresToolEntries` spread once (`tools/registry.ts:123`); `findTool:471`; `providerVisibleTools:520`; no availability predicate; `LIVESTOCK_ONLY_TOOLS` does not include it.
- **Handler.** `tools/registry/structures.ts:69-192` — resolves id, checks `structureInUse`, computes gross, calls `auctionSettlement` (3% commission + caller transport), computes book/gain/loss, posts ledger, removes structure.
- **Engine mutation.** `state.structures.filter(...)` (`:164-166`), ledger and `finance.cashCents = accountBalanceCents(ledger,'cash')` (`:155-175`). No machine/herd mutation.
- **Scheduler/Night caller.** Sale is synchronous; no work order. Terminal settlement posting is `season/attempt.ts#terminalSettlementPosting` on the forced-liquidation basis only (design doc `lat.md/scoring.md`).
- **Persisted state + invariants.** `assertStateInvariants` (`engine/state/invariants.ts:89`) requires ledger cash = `finance.cashCents` and unique ids; the sale preserves both. No invariant blocks a sale while a herd references the structure (BMS-08).
- **Observation/alert.** `assetSales` slice publishes structures with `resaleValueCents`, `condition`, `enablingTool:'get_structure_status'` (`engine/observe-views.ts:837-855`); sale result echoes gross/commission/transport/gain/loss/ignoredArgs.
- **Ledger/NAV settlement.** `postLedgerEntry` balanced post (`cash` debit, `structures` credit, `other_income` gain or `losses` debit) (`tools/registry/structures.ts:117-163`); NAV basis/write-down `engine/scoring.ts:259-281`, `:465-468`.
- **Exact source symbols.** `tools/registry/structures.ts#structuresToolEntries:59`, `#structureSaleGrossCents:45`, `#structureInUse:22`, `engine/machinery.ts#resaleValueAtCondition:266`, `#auctionRealisedGrossCents:1195`, `#auctionSettlement:1300`, `engine/scoring.ts#scoreFarmRun:813`, `#rawNavSums:465`.
- **Evidence class.** source-verified; the "sound vs damaged worth" claim is source-derived arithmetic; no runtime probe.

## Findings

- **BMS-02 (Critical)** — repair inflates the full-basis that sale/NAV later realise.
- **BMS-06 (High)** — sale is one-way; no reacquisition.
- **BMS-08 (Medium)** — sale does not evict housed herds/laid-up machines.
- **BMS-09 (Medium)** — ad-hoc sale pricing plus caller-controlled transport; named helpers unwired for structures.
- **BMS-11 (Low)** — provider schema omits `structure_id`/`transportCents` that dispatch accepts.

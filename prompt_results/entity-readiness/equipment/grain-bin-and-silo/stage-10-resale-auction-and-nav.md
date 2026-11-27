# Stage 10 — Resale, auction and NAV

**Verdict: Partially functional.** `sell_structure` is a live, idempotence-safe, condition-priced disposal that removes the asset and posts a balanced ledger entry. However, it uses a handler-local gross helper instead of the canonical `resaleValueAtCondition`/`auctionRealisedGrossCents`, and accepts a caller-supplied `transportCents`, so auction fees/terms are not fully engine-derived; a second sale is refused by `UNKNOWN_STRUCTURE`.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `sell_structure` (domain `machinery`, phase `M/A/E`) registered once (`tools/registry/structures.ts:59-195`, `tools/registry.ts:123`). |
| Reachable | Pass | `structureId` from `state.structures`; in-use guard prevents disposal with stored grain/work orders. |
| Executed | Pass | Ledger post, structure removal, cash recompute from ledger. |
| Effective | Partial | Condition pricing applied once and consistent with NAV; canonical auction helpers bypassed and transport caller-set (GB-06). |
| Observable + recoverable | Pass | `assetSales.structures` slice (`engine/observe-views.ts:837-855`), `get_structure_status`, `PRECONDITION_FAILED` with `enablingTool: 'manage_storage'`. |
| Settled + durable | Pass | `accountBalanceCents` reconciles `finance.cashCents` (`structures.ts:172-175`); NAV asset/liability checks (`engine/scoring.ts:868-877`). |
| Repeatable + economical | Partial | Disposal is terminal and no bin reacquisition tool exists (GB-02); economics not runtime-probed. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Resale at condition 70 publishes 800000¢ but real disposal prices condition | source-verified | `engine/scenario.ts:78-84`; `tools/registry/structures.ts#structureSaleGrossCents` :45-56 | Confirmed: gross = basis × condition/100 = 560000¢ at condition 70 |
| `resaleValueAtCondition`/`auctionRealisedGrossCents` live callers of a sell action | source-verified | `engine/machinery.ts#resaleValueAtCondition` :266-278, `#auctionRealisedGrossCents` :1195-1248; callers `tools/registry/machinery.ts:296,622`, `tools/registry/machinery-auction.ts:180`, `tools/registry/quotes.ts:431` | Confirmed for machines; **not** for structures (GB-06) |
| Auction fees/terms from source truth, not caller price | source-verified | `tools/registry/structures.ts:10-19` ignores caller price keys; `:108` caller `transportCents`; `engine/machinery.ts#auctionSettlement` :1300-1319 | Partial (GB-06) |
| Cash/receivables/NAV post once | source-verified | `structures.ts:117-175`; `engine/ledger.ts#postLedgerEntry` :132 | Confirmed |
| Failed/damaged structure worth less than maintained | source-verified | `engine/infrastructure-assets.ts#applyStructureWeatherDamage` :381-402; `engine/scoring.ts#structureWriteDownCents` :268-281 | Confirmed |
| Structure removed from inventory on sale | source-verified | `structures.ts:164-166` | Confirmed |
| Double sale refused | source-verified | `structures.ts:80-89` `UNKNOWN_STRUCTURE` | Confirmed |
| `scoreFarmRun` counts asset and stored-grain liability | source-verified | `engine/scoring.ts#scoreFarmRun` :813; `computeNav` :635; sums `:452-518`; `terminalSettlementPayout` (`:19` in `lat.md/scoring.md` mapping): `season/attempt.ts` | Confirmed |

## Full trace

- **Public tool/action + exact schema.** `sell_structure` keys `structureId`/`structure_id`, `transportCents` (generated fallback schema `tools/input-schema-fallbacks.json:tools.sell_structure` includes `structureId`, `action`; `transportCents` is read via `numberArg` but not enumerated in the fallback key set — the generated closed provider schema therefore cannot express it; the dispatcher validation schema is broader). Caller price aliases are reported in `ignoredArgs` (`structures.ts:102-104`, `:189`).
- **Registration/availability predicate.** `structuresToolEntries` registered once (`tools/registry.ts:123`); `TOOL_REGISTRY` (`:380`), `providerVisibleTools` (`:520`), `exportToolSchemas` (`:586`), `availableToolsForState` (`:498`); duplicate tool names throw (`:432-441`).
- **Handler.** `sell_structure` (`tools/registry/structures.ts:69-192`): existence → `structureInUse` guard → engine gross → `auctionSettlement` → book/gain/loss postings → remove structure → recompute cash.
- **Engine mutation.** `structureSaleGrossCents` uses `fullResaleValueCents ?? resaleValueCents` × condition/100 (`structures.ts:45-56`); `auctionSettlement` applies 3% commission and subtracts transport (`engine/machinery.ts:1300-1319`); `postLedgerEntry` (`engine/ledger.ts:132`) writes balanced entries; `accountBalanceCents` (`:194`) resets `finance.cashCents`.
- **Scheduler/Night caller.** Sale is synchronous; Night scoring reads structures (`engine/scoring.ts:465-466`) and `season/attempt.ts#terminalSettlementPosting` posts only on forced-liquidation basis (`lat.md/scoring.md:19`).
- **Persisted state + invariants.** `state.structures` removal; ledger cash equals `finance.cashCents` enforced by `assertStateInvariants` (`engine/state/invariants.ts:89`, hub cross-cutting ledger check); `assertNavBreakdownReconciles` (`engine/scoring.ts:868-877`).
- **Observation/alert.** `assetSales.structures` slice (`engine/observe-views.ts:837-855`) publishes `resaleValueCents`, `condition`, `enablingTool: 'get_structure_status'`; `get_structure_status` reports damage and enabling tool.
- **Ledger/NAV settlement.** One `cash`/`structures`/`other_income` or `losses` posting (`structures.ts:117-163`); NAV structure bucket and write-down (`engine/scoring.ts:259-281`, `:465-466`); lot value remains in inventory until separately sold.

## Findings

- **GB-06 (Medium)** — structure sale bypasses canonical resale/auction helpers and lets the caller set transport; `transportCents` is not in the generated closed schema, so a provider cannot actually express it while the handler still reads it.
- **GB-02 (High)** — no reacquisition path after sale.

Historical cross-check: caller-controlled auction fees reported in `agent-readiness-v3` are closed for non-crop/machinery auctions (`engine/machinery.ts#auctionSettlement`, `tools/registry/machinery-auction.ts:180`); this audit finds the *structure* sale path still uses a handler-local price basis.

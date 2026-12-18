# Stage 6 — Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Fee posts once, rule-owned | `RESIDUE_TEST_FEE_CENTS = 1,500` (`food-safety.ts:239`); `postLedgerEntry` debit `professional_fees` / credit `cash` (`tool:283-295`); cash recomputed from `accountBalanceCents` (`:301`); idempotency by persisted result means no second fee (`:245-263`) | source-verified |
| Fine posts once when cash suffices | `fineKey = productId:lotId:yearIndex` + `marketSalePaths.residueFinePosted` marker (`tool:308-362`); sale path adds `residueFineOnceKey`/`hasLedgerOnceKey` (`registry-livestock-sales.ts:825-829, 839-856`); invariants validate the marker (`invariants-extra.ts:3187-3194`) | source-verified |
| **Fine waived when cash is short** | tool: `fineLedger = ... violationState.finance.cashCents >= fineCents ? postLedgerEntry(...) : null` (`tool:316-337`); sale: same guard (`registry-livestock-sales.ts:837-857`). `postLedgerEntry` (ledger.ts:150) has no cash floor; `payOrAccrue` (ledger.ts:373-409) is the authority that books the full liability to `accounts_payable` but is **not** used. The `residueFinePosted` marker is only set when the ledger posted, so the fine is permanently lost (re-test returns `alreadyTested`) | source-verified — FSL-01 |
| Integer cents | fee/fine constants and result `fineCents` are integers; `residueTestResult.fineCents` invariant requires non-negative safe integer (`invariants.ts:504-508`) | source-verified |
| Blocked/rejected lots are not receivables | rejection path returns zero payable (`registry-livestock-sales.ts:897-909`); `refusedLotDisposal` sets `payableCents:0` (`food-safety.ts:712-731`); no cash leg on a `RESIDUE_REJECTED` sale | source-verified |
| NAV includes residue and traceability | `environmentalQualityBreakdown` adds `+100c` per passing result, `−500c` per failing result, bucket capped `±10,000c` (`scoring.ts:557-561, 712-742`); `traceabilityCreditCents` added (`:741`); both bases from `scoreFarmRun` (`:1291`) | source-verified |
| Persistence across tick/year | `residueTestResult` and `residueFinePosted` are plain `FarmState` fields with no rollover/deletion; `runTick` calls `assertSummaryInvariants` then `assertStateInvariants` on every tick (`tick.ts:83-119`); the same hub runs on persisted reads (`invariants.md#Invariant hub`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `run_residue_test` result data (`feeCents`, `feePosted`, `fineCents`, `finePosted`, `fineKey`), sale result `RESIDUE_REJECTED` data.
- **Registration/availability predicate:** `registry.ts:154/1054`, phase `M/A/E`.
- **Handler:** `runResidueTest` ledger section (tool:283-363); sale handler fine block (`registry-livestock-sales.ts:821-895`).
- **Engine mutation:** ledger entries, `finance.cashCents`, `residueFinePosted`, `inventory[].residueTestResult`, compliance violation.
- **Scheduler/Night caller:** Night compliance/inspection can later price the violation; cash/NAV settlement fields are read by the Night finance chain.
- **Persisted state & invariants:** `invariants.ts:473-508`, `invariants-extra.ts:3187-3194`, `assertStateInvariants` per tick (`tick.ts:117`).
- **Observation/alert:** `get_residue_status` mirrors the same outcome; NAV breakdown published in scoring.
- **Ledger/NAV settlement:** `postLedgerEntry` / `postOnceKeyedLedgerEntry` / `accountBalanceCents`; `scoreFarmRun` and `environmentalQualityBreakdown`.
- **Exact source symbol:** `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#payOrAccrue`, `src/farmbench/engine/scoring.ts#scoreFarmRun`.

## Assessment

**Fail on fine settlement.** Posting is once-keyed and NAV/invariants are durable, but the fine is silently waived whenever cash is below 30,000c (FSL-01), which is a major compliance/economic gap: a cash-poor farm faces no financial consequence for a failed residue test. Transactions that do post are integer, balanced and correctly excluded from receivables.

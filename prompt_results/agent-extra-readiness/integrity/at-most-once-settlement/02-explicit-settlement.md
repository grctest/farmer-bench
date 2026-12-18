# Stage 2 — Explicit settlement (`settle_ecosystem_credits`)

Question: does the explicit ecosystem-credit settlement tool pay once, write `note: 'credits settled'`, and is it reachable in a normal season?

## Tool identity and reachability

- Definition: `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool` (order 125, domain `ecosystem_markets`, action `settle`, phase `*`).
- Registration: exported in `advancedSystemsToolEntries` (`src/farmbench/tools/registry/advanced-systems.ts` line 3099) and merged into the canonical registry (`src/farmbench/tools/registry.ts#orderedTools`). No `available` predicate and no prerequisite, so it is dispatchable in any phase of a normal run.
- Input: reads only `recordId` (`stringArg(input, 'recordId')`). The tool has no hand-written `inputSchema`; the provider surface comes from the generated fallback (`src/farmbench/tools/input-schema-fallbacks.json`, `settle_ecosystem_credits` includes `recordId`) and the dispatcher boundary stays permissive for this tool (`src/farmbench/tools/registry-types.ts#ToolDefinition.inputSchema` documents that behaviour).
- Committed-artifact caller: the scripted sales-mechanic scenario `energy_biogas_ecosystem_credits` (`src/farmbench/runner/scripted.ts` lines 883–903) invokes `settle_ecosystem_credits` with `recordId: 'ECO-P7-CREDIT'` on a pre-verified record, under the default seed `'1'` of `runSalesMechanicScenario` (lines 936–938). This is the seeded-dispatch path the prompt asks about, in committed form.

## Execution trace

`settleEcosystemTool.invoke` (`src/farmbench/tools/registry/advanced-systems.ts`):

1. `records.find(id)`, else `UNKNOWN_RECORD`.
2. `record.status !== 'verified'` → `NOT_VERIFIED`.
3. `ecosystemCreditsSettled(record)` → `ALREADY_SETTLED`. The guard (`src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsSettled`) is true when both `settledYearIndex`/`settledDay` are present **or** `note === 'credits settled'`.
4. CRP conflict on `record.lastVerificationYearIndex ?? record.startedYearIndex` → `PROGRAM_CONFLICT`.
5. Programme must exist in the catalog → `UNKNOWN_PROGRAM`.
6. `onceKey = ecosystemSettlementOnceKey(record)`; `hasLedgerOnceKey` → `ALREADY_SETTLED`.
7. `paymentCents = ecosystemSettlementCents(record, program)` = `ecosystemCreditPaymentCents(program, record.creditsIssued)`; `<= 0` → `NOTHING_TO_SETTLE`.
8. `postLedgerEntry(state.ledger, clock, 'Ecosystem credits <id>', [cash debit, other_income credit], onceKey)`.
9. `ecosystemSettlementMarker(record, clock)` writes `note: 'credits settled'`, `settledYearIndex`, `settledDay`; the record is replaced, `finance.cashCents` is re-derived from the ledger, and `data: { paymentCents, record }` is returned with `OK`.

## What works

- **Pay-once is double-guarded**: the marker check (step 3) and the ledger once key (steps 6 and 8) both run before any posting, and `postLedgerEntry` itself refuses a duplicate once key (`src/farmbench/engine/ledger.ts#postLedgerEntry`, lines 169–174). A second call returns `ALREADY_SETTLED`.
- **The marker is the documented shape**: typed year/day plus the note mirror, exactly what `lat.md/marketing-channels.md#Ecosystem markets` promises. The state invariant enforces that the typed pair is written together and is not before `startedYearIndex` (`src/farmbench/engine/state/invariants-advanced-systems.ts#assertEcosystemRecord`).
- **Cash and income move together**: one balanced two-leg posting, and `cashCents` is re-read from the ledger rather than incremented.
- **Retry is observable**: the agent gets `ALREADY_SETTLED`, not a silent no-op.

## What is broken or missing for an agent

- **F-05 (Medium): settlement is not announced and not reflected in status.** The tool pushes no notice (the Night passes do push `ECOSYSTEM_CREDITS_SETTLED`), leaves `status: 'verified'`, and the sales/externality projections still count the record. An agent that trusts its observation will retry the tool instead of reading the record.
- **F-11 (Low): status is checked before the marker.** A record settled and then expired by Night answers `NOT_VERIFIED` on a later explicit call, hiding the idempotency signal.
- **F-10 (Low): a failed verification is terminal.** `verify_ecosystem_credits` persists `status: 'rejected'` on invalid evidence (`verifyEcosystemCreditsFromState`), and `settle_ecosystem_credits` then answers `NOT_VERIFIED` forever. Corrected evidence cannot be retried on the same record; the agent must re-enroll and pay the registry fee again.
- **F-09 (Low): the explicit tool and the lifecycle pass price from the live programme, while the compliance-sweep pass prices from the frozen quote.** All share one once key, so whichever runs first fixes the amount.

## How to fix

- In `settleEcosystemTool`, push the same `ECOSYSTEM_CREDITS_SETTLED` notice used by Night (`ecosystemSettlementNoticeId`) and optionally move the record to a terminal settled status (or expose `settled: true`).
- Check `ecosystemCreditsSettled` before the status check and return `ALREADY_SETTLED` for an expired-but-settled record.
- Allow re-verification of a `rejected` record (reset to `enrolled`) or keep evidence validation non-destructive until it passes.
- Give the tool a hand-written closed `inputSchema` like `verify_ecosystem_credits` so the provider contract is explicit rather than fallback-generated.

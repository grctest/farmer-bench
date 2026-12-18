# Stage 2 — Outcome helpers

Question: do `contractRollOutcome`, `contractCancelOutcome` and `forceMajeureClaimStatus` have live
callers, or are they dead decision helpers?

## Caller map

| Helper | Definition | Live callers |
|---|---|---|
| `contractRollOutcome` | `src/farmbench/engine/marketing-contracts.ts:1526-1575` | `src/farmbench/tools/registry/advanced-systems.ts#rollForwardContractTool` (1489) — registered as `roll_forward_contract` (`advancedSystemsToolEntries`, 3077–3086). |
| `contractCancelOutcome` | `marketing-contracts.ts:1592-1645` | `advanced-systems.ts#cancelForwardContractTool` (1821) — registered as `cancel_forward_contract`. |
| `forceMajeureClaimStatus` | `marketing-contracts.ts:1659-1684` | `advanced-systems.ts#claimForceMajeureTool` (1989); `tools/registry/quotes.ts#getContractTerms` (756); `tools/registry/compliance.ts#getForceMajeure` (836); internal `marketing-contracts.ts#fileForceMajeureRecord` (270). |

All three are **live**, not dead: the "advisory-only helper" suspicion is disproved at the caller
level. Whether those callers can commit is a different question (stages 4–6): the roll caller is
unreachable at validation, and the cancel/claim callers are rejected by the invariant gate after the
handler runs.

Related helper with a live caller: `forceMajeureReconciliationCents`
(`marketing-contracts.ts:111-116`) is called by `settleDueForwardContracts` (1049).

## Findings

### H1 [High] `isRelievedOrCancelledStatus` is published for a consumer that does not exist

- **Where:** `src/farmbench/engine/info-state.ts:151-167` defines `EXCUSED_CONTRACT_STATUSES`
  (`['relieved','cancelled']`), `isExcusedContractStatus` and the alias
  `isRelievedOrCancelledStatus`, documented as "Alias used by the state-invariant owner".
  The state-invariant owner (`src/farmbench/engine/state/invariants.ts#assertMarket`, 1752–1856)
  never imports it; its status whitelist at 1805 is
  `['open','pending_payment','settled','defaulted']`.
- **Why it matters:** the two tools that produce excused statuses
  (`advanced-systems.ts:1902-1911`, `2006-2015`) are guaranteed to produce an invalid state. The
  helper that was supposed to keep the invariant in sync is an orphan, which is exactly how the
  mismatch escaped.
- **Evidence:** source-verified (grep over `src/` finds callers only in `advanced-systems.ts` for
  `isExcusedContractStatus`; zero for `isRelievedOrCancelledStatus`).
- **Fix:** use the predicate in `assertMarket` (see stage 5/6 findings) or delete the alias and stop
  documenting a consumer that does not exist.

### H2 [Low] Helpers price but do not own the state patch

- **Where:** `contractRollOutcome` / `contractCancelOutcome` return economics only; the handlers
  rebuild the contract patch themselves (`advanced-systems.ts:1550-1566`, `1902-1911`).
- **Why:** the helper's `netCents` and the persisted contract can drift (the cancel handler derives
  `spreadCents = outcome.netCents + outcome.feeCents` separately at 1848).
- **Fix:** return the contract patch from the helper and have the handler apply it once.

## Verdict for the stage

Helper liveness **passes**; the supporting predicate is orphaned (**H1**), which directly enables the
cancel/claim blockers.

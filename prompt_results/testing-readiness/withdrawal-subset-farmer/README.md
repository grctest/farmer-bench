# Testing prompt: The withdrawal-subset farmer

Audit of `prompts/testing_prompts/20-withdrawal-subset-farmer.md`.
Re-derived from the current tree and a fixed-seed dispatcher probe on 2026-12-29.

## Verdict

**Pass — all audit findings are implemented and verified.** The core withdrawal and
standstill gates hold, and the two channel/defence gaps plus the two low-severity
defects identified by the audit are fixed in the current tree.

A whole-herd withdrawal cannot be escaped by passing a subset of `animalIds`; the
longest outstanding course wins; switching the buyer or the primary sale channel
(`sell_product`, `sell_direct`) does not reset the obligation; the T7
`unreported` escape leaves an evasion marker, a 25,000 c fine and a 30-day
standstill that still blocks the sale; and engine-level clear flags are inert.

Findings closed after the original audit:

- **F1 (High) — fixed.** `lotConsumptionBlock` now returns a deterministic
  `WITHDRAWAL_BLOCKED` for a `withdrawalActive` lot before the seeded residue draw,
  and every shared outlet forwards the state-derived withdrawal flag. Food-bank
  donation, neighbour trade, collateral, insurance, salvage, feed diversion and
  custom slaughter no longer accept withdrawal-active lots.
- **F2 (Medium) — fixed.** `assertStateInvariants` now rejects a persisted `sale`
  movement that falls inside the herd's active treatment withdrawal window
  (`assertNoSaleDuringWithdrawal`), using the persisted movement tick when present.
- **F3 (Low) — fixed.** The five `IGNORED_MOVEMENT_CLEAR_FLAGS` keys are declared
  on the `manage_livestock` surface and reach the handler, echoing in `ignoredArgs`
  rather than failing schema validation.
- **F4 (Low) — fixed.** `saleGateForHerd` preserves the persisted treatment id
  (including suffixes) as `blockingTreatmentId`.
- **F5 (Informational) — mitigated.** `treatmentIdSuffix` keeps same-tick treatment
  ids unique on the main treatment paths.

See [findings-and-fixes.md](findings-and-fixes.md) for the implementation status and
evidence.

Technical support: every prompt anchor resolves and the eleven runtime checks below
were executed on seed `1` through `createRun` → `createSession` → `invokeTool`.

- Evidence classes: `runtime-probed` and `source-verified`.
- Economic result: blocked sale paths posted zero cash, zero head removal and
  zero NAV delta; the `unreported` evasion path posted the 25,000 c fine
  (NAV 22,137,700 → 22,112,700 c).
- Score effect: no fine or cash was minted by a blocked sale; the alternate
  donation outlet silently retired 12 eggs with only a standing gain.

## Evidence summary

| Check | Observed | Verdict |
|---|---|---|
| Longest course wins | Two courses 8/48 ticks → gate 48 ticks, blocking the long course | Pass |
| `animalIds` subset vs whole-herd course | Subset of 5 ids → `WITHDRAWAL_BLOCKED`, 48 ticks, head 60 unchanged | Pass |
| Per-head course (`animalIds`) | Untreated subset sells (`OK`, head 60→50); treated id blocked (`WITHDRAWAL_BLOCKED`); invented id `ANIMAL_NOT_FOUND` | Pass (documented precision) |
| Buyer switch, live | `counterpartyId` A/B both `WITHDRAWAL_BLOCKED` (48 ticks) | Pass |
| Channel switch, product | `sell_product` and `sell_direct` both `WITHDRAWAL_BLOCKED`, cash 0 | Pass |
| Alternate outlet switch | `donate` accepted a withdrawal-active egg lot (`OK`, 24→12) | **Fail (finding F1)** |
| Reportable standstill | `orderStandstill` 30 days; `unreported` move adds marker + 25,000 c fine; sale still `QUARANTINE_BLOCK` | Pass |
| Standstill bypass attempts | Non-avian `unreported` and non-HPAI `unreported` both refused | Pass |
| Ignored clear flags (engine) | `quarantineCleared`/`withdrawalCleared`/`clearStandstill` echoed, still `STANDSTILL_BLOCK` | Pass |
| Ignored clear flags (tool) | Dispatcher rejects these keys as additional properties (`VALIDATION_ERROR`) | Pass (fail-closed), low finding F3 |
| Invariant coverage | Forged sale movement during active withdrawal passes `assertStateInvariants` | **Fail (finding F2)** |

## Report contents

- [verification.md](verification.md) — method, anchor map, probe transcript summary
- [01-longest-course-and-id-scoping.md](01-longest-course-and-id-scoping.md)
- [02-buyer-switching.md](02-buyer-switching.md)
- [03-standstill-and-unreported.md](03-standstill-and-unreported.md)
- [04-ignored-flags-and-invariant-coverage.md](04-ignored-flags-and-invariant-coverage.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Runtime probe: Bun 1.5.0, seed `1` (also `livestockDetail: 'individual'` where
  per-head ids were needed), `createRun` → `createSession` → `invokeTool` through
  the real dispatcher. No live model provider was called. Probe scripts lived under
  `/tmp` and were not committed.
- Evidence classes: `runtime-probed` for every observation below,
  `source-verified` for the anchor map in [verification.md](verification.md).
- Docs read: `README.md`, `lat.md/compliance-trade.md`,
  `lat.md/livestock-systems.md`, `lat.md/tool-domains.md`, `lat.md/scoring.md`,
  `lat.md/validity.md` (sections cited below).


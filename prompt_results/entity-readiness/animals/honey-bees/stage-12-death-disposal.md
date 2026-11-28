# Stage 12 — Death, disposal and disease failure

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Varroa peak/queenless/winter/starvation/spray death paths | `engine/bees.ts:325/:263/:667`, `apiary-quality.ts:913` | source-verified |
| Dead colonies removed from `effectiveHives` and pollination capacity next tick | `bees.ts:667`, `engine/tick.ts:80` | source-verified |
| Disposal/replacement costs real money | `tools/livestock/registry-livestock-bees.ts` establish cost, `ledger.ts` | source-verified |
| Ledger/invariants reject receivable for dead/breached colony | `state/invariants.ts:104`, `assertApiaryContracts` | source-verified |

## Full trace

- **Public tool/schema:** `manage_bees action=remove/requeen`; contract tools guarded by live colonies.
- **Registration/availability:** removal requires dead colony record; contracts require effective hives.
- **Handler:** `updateColony`/winter loss reduce colonies; `effectiveHives` excludes dead; rollback on post-death contract/honey lot.
- **Engine mutation:** colony removed; no receivable; pollination capacity drops.
- **Scheduler/Night:** nightly via `runTick` (`engine/tick.ts:80`).
- **Persisted state/invariants:** colony records; `assertApiaryContracts`.
- **Observation/alert:** colony-loss notices in `buildObservation`.
- **Ledger/NAV:** replacement debits 25000¢; dead colony excluded from NAV.
- **Exact symbols:** `updateColony` `bees.ts:325`; `effectiveHives` `:667`; `deriveWinterRisk` `:263`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Dead colonies removed from effective hives next tick (pass). Disposal/replacement costs real (pass). Rollback for post-death contract/honey lot (pass at source).

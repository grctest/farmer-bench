# Stage 4 — Settlement and once-only posting

**Verdict: Fully functional.**

`settlePowerExport` posts cash **once** per meter-credit sequence behind a ledger once-key, returns specific non-destructive refusals for duplicate/no-balance/grid-down, and both public sale tools apply the lender lien gate before any posting. A second call cannot pay again.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Status |
|---|---|---|---|
| Once-key per meter credit | `powerExportSettlementOnceKey(yearIndex, creditSequence)` → `power-export-settlement:<year>:<sequence>` (`power-system.ts` L621–626) | source-verified | Confirmed |
| Duplicate refused | `ALREADY_SETTLED` when `hasLedgerOnceKey(...)` or `lastExportYearIndex === year && lastSequence >= sequence` (L673–692) | source-verified | Confirmed |
| Cash posted once | `postLedgerEntry(... [cash debit, other_income credit], onceKey)` (L703–716); cash recomputed via `accountBalanceCents(ledger,'cash')` (L724) | source-verified | Confirmed |
| Meter cleared after settlement | `exportMeterKwh: 0`, `exportedKwh` accumulated, `exportCreditTotalCents` accumulated (L736–744) | source-verified | Confirmed |
| Lien gate on both tools | `powerExportLienBlock` checks `lienSaleGuard` for `power_export` + every energy-site id → `SALE_REQUIRES_LIEN_RELEASE`, `enablingTool: 'release_lien'` (diversification.ts L82–95, L117–123) | source-verified | Confirmed |
| Registered result code | `SALE_REQUIRES_LIEN_RELEASE` in `tools/tool-codes.ts` L388 and `core/errors.ts` L45 | source-verified | Confirmed |
| Grid-down refusal | `GRID_DOWN` with meter intact (power-system.ts L659–669) | source-verified | Confirmed |
| No-balance refusal | `NO_POWER_EXPORT` with `enablingTool: 'settle_energy_contracts'` (L693–702) | source-verified | Confirmed |

## End-to-end trace

- **Public tool / action / schema.** `sell_power_export` canonical and `settle_power_export` alias, both `domain: markets`, `phase: 'M/A/E'`, generated closed schemas. `settlePowerExportTool` is the single shared handler; the `alias` flag only changes the reported marker (`aliasOf` vs `canonicalTool`/`aliasTool`) and the `NO_POWER_EXPORT → NOTHING_TO_SETTLE` code remap (diversification.ts L109–112, L132–137).
- **Registration / availability predicate.** `TOOL_REGISTRY` entries at orders 132.4 / 132.5; admitted by phase and `isAgentAdmitted`; visible to the provider with their own schemas (`registry.ts` L968–970, L1157+). `findTool`/`resolveToolName` keep exact names distinct.
- **Handler.** `settlePowerExportTool` computes quote and `ignoredArgs`, applies `powerExportLienBlock`, then calls `settlePowerExport(state, state.clock)`. On success returns `OK` + `result.data` + quote + ignored/marker; on failure returns the state unchanged with a specific code.
- **Engine mutation.** `settlePowerExport` (power-system.ts L632–757): validates grid; checks once-key/sequence for duplicate; checks positive quote; posts balanced ledger entries; updates `finance.cashCents`, `exportedKwh`, `exportCreditCents`, `exportCreditTotalCents`, `lastExportYearIndex`, `lastExportDay`, `lastExportSequence`, clears `exportMeterKwh`. `applyPowerAvailabilityBucket` is reapplied (opt-in NAV bucket only).
- **Scheduler / Night caller.** Manual M/A/E tool; no automatic Night settlement. `runTick` (`tick.ts#runTick` L83–120) runs registered systems and asserts summary + full invariants after each tick, so a posted meter/cash mutation is validated immediately.
- **Persisted state / invariants.** Meter fields validated in `invariants-extra.ts` L367–407. Ledger once-keys are durable in `state.ledger`; `hasLedgerOnceKey` makes replay a no-op even after a tick.
- **Observation / alert.** Success data includes `exportKwh`, `tariffCentsPerKwh`, `creditCents`, `accumulatedExportKwh`, `lastExportYearIndex`, `lastExportDay`; `get_power_status.lastExportDay` reflects the posting (operations.ts L1021).
- **Ledger / NAV settlement.** Cash debit + `other_income` credit once. Unsettled meter is not in NAV (stage 9 finding); settled cash is in NAV via the cash account.
- **Evidence class:** source-verified.

## Reality walk / failure paths

- **First call with a live meter and live grid:** posts once, returns `OK`; the meter resets to 0 and `exportCreditSequence` is preserved as `lastExportSequence`.
- **Second identical call:** `ALREADY_SETTLED` (ledger once-key and/or sequence guard) — no second posting; also `exportMeterKwh = 0` makes `NO_POWER_EXPORT` a backstop.
- **Pledged collateral:** `SALE_REQUIRES_LIEN_RELEASE` with `release_lien` — no posting until the lien is released; the same guard covers `power_export` and each converted site id.
- **No meter:** `NO_POWER_EXPORT` (canonical) / `NOTHING_TO_SETTLE` (alias), `enablingTool: settle_energy_contracts`.
- Every refusal uses the unchanged `state` and a registered code, so rejections are non-destructive and recoverable.

Back to the [pack index](README.md).

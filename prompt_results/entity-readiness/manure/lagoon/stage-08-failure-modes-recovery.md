# Stage 8 — Failure modes and recovery (`lagoon`)

**Verdict: Pass, except the spreader-capacity path has no live guard (F-02).** **Evidence class: source-verified** (no runtime probe).

## Evidence matrix

| Failure mode | Rejection / path | Specific & non-destructive | Recovery | Source |
|---|---|---|---|---|
| Overflow (lagoon full) | `MANURE_OVERFLOW` notice + 18,000¢ fine; overflow mark; fine once per episode | Specific code, dated stable notice id; no mass minted (clampLoss debited from herd pool and mass ledger) | Haul/pile to drop level ≤ 90% capacity, which clears the mark (`manure-storage.ts:618-623`) | `manure-storage.ts:590-617,692-700` |
| Missed waste collection | `COLLECTION_MISSED` notice, once per due ordinal marker; standing hit | Specific; idempotent stamp keyed on due ordinal | `collect_waste` tool posts duty and refreshes `lastCollectionDay` | `waste-system.ts:499-540`, `tools/registry/operations.ts:226+` |
| Expired dead-stock deadline | `deadStockDeadlineHours(severity)` 24–72 h; overdue notice/penalty in husbandry & predation paths | Severity-scaled hours, no destructive state change on read | Dispose/remediate via livestock duties | `waste-system.ts:379-400`, `livestock-husbandry.ts:1572`, `predation.ts:837` |
| Setback breach | `manureSetbackCheck.breach` → efficacy cut + `manure_runoff` violation; committable (free will with fines) | Specific warnings; no silent state mint | Restore correct field distances / incorporate; avoid repeat escalation | `manure-application.ts:646-684`, `tools/registry/manure.ts:577-598` |
| Winter ban | `manureWinterSpreadAssessment` / provisional calendar ban → efficacy cut + `manure_window` violation | State-derived; caller `emergencyDnrVariance` ignored/echoed | Only a state-issued variance (`manureVarianceActive`) lifts it; otherwise wait for legal window | `manure-application.ts:140,182,204+`, `tools/registry/manure.ts:462-515` |
| Insufficient spreader capacity | **No guard / no work order** | Not implemented; `apply_manure` description says machinery/labour not modelled | N/A (scope gap) | `tools/registry/manure.ts:846` — see F-02 |
| Caller-forged nutrient value | `animalUnitCapacity`, grade/nutrient keys ignored; `MANURE_PROFILE_BANDS` authoritative; unknown profile → `UNSUPPORTED` | Specific validation; no cash/nutrient mint; `ignoredArgs` echo | Supply supported species profile and valid units | `tools/registry/manure.ts:325-447,453-495`, `manure-application.ts:37-97,456+` |
| Insufficient inventory / cash / cap | `INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS`, `RECORD_CAP_EXCEEDED`, `NOT_FOUND`, `VALIDATION_ERROR` | All return unchanged state | Haul less, borrow (`borrow_operating_line`), or wait next year for haul cap | `manure-storage.ts:343-391,747-859,862-933` |

## Complete trace

- **Overflow recovery detail.** The fine is stamped by an in-memory `Set` of facility ids persisted as `manureOverflowMarks` (`manure-storage.ts:572,592-617,698`). A second consecutive overflow of the same facility posts no second fine until freeboard recovers. `uniqueNoticeId` prevents duplicate notice ids on replay (`:605-608`).
- **Forged-value detail.** `apply_manure` ignores caller `animalUnitCapacity` (echoed at `tools/registry/manure.ts:333-338`), `snowCoverCm`/`groundFrozen` (`:459-460,472-475`), `emergencyDnrVariance` (`:478-482`), and unstamped `waterClass`/`incorporatedWithin24hSameDate`/`permanentVegetatedBufferFt` (`:540-556`). Gross nutrients are recorded with `efficacyFactor` explicit and scaled values settle into soil exactly once (`:648-710`). `applyFinishedCompost` repeats the same state-derived gates (`manure-storage.ts:1013-1097`).
- **Non-destructive guarantees.** Every rejection path returns the input `state` unchanged (`ManureResult` false branch, `manure-storage.ts:207`); no fine, notice, ledger entry or inventory change occurs on rejection. Idempotency guards: same-day amendment (`soil-amendments.ts:254-263`), haul/haul-id sequence (`manure-storage.ts:788-799`), settled-lot repeat (`tools/registry/manure.ts:69-88`), MMP penalty marker (`compliance.ts:647-648`), construction-review marker (`:617-618`).
- **Ledger/NAV settlement on failure.** None — rejected calls do not post. Successful fines post `fines`/`cash` and appear as obligations/negative cash; the mass conservation and cap invariants run on the next tick (`state/invariants.ts:200-201`, `tick.ts:116-118`).

## Note

All guards above are source-verified as specific and non-destructive. Whether a specific guard actually fires in a fixed-seed 365-day run was **not re-probed**.

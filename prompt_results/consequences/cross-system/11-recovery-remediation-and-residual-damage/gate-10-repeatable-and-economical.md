# Gate 10 — Repeatable and economical

**Verdict: Partially functional (source-verified); economic result not verifiable without a runtime probe.** A second recovery cycle reaches a terminal state without a harness fault in source: every refusal is a typed code, every success is a deterministic state transition, and no recovery path throws on a repeated or out-of-order call. The economics are bounded by the gates above; the outstanding gaps are F1 (field contamination never priced at sale) and F2 (treatment course cash-free).

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | All recovery and exit tools in gate 1; strict schema rollout rejects unknown keys with `VALIDATION_ERROR`; permissive tools echo `ignoredArgs` |
| Registration/availability predicate | `availableToolsForState` filters by phase/domain; `validateToolArgs` enforces the declared schema and ignored-arg policy before dispatch |
| Handler | Every handler returns a `ToolInvocationResult` with `{state, code, data}`; no handler raises for a repeat call unless its own input is malformed (caught by validation as `VALIDATION_ERROR`) |
| Engine mutation | Repeating an action is either blocked by a state gate or idempotent via once keys; the state after the second call is byte-stable where refused |
| Scheduler/Night caller | Night passes are deterministic; once-keyed; repeated ticks do not double-apply |
| Persisted state | `ledger.postings`, `programsState`, herd/lot/machine/block records; bounded slices (`treatmentPrecision.slice(-16)`, `yieldHistory` caps) prevent runaway state |
| Observation/alert | Every terminal state publishes a readout (`get_observation`, `get_nav_breakdown`, `get_food_safety_status`, `get_machinery_status`) |
| Recovery action | A second cleanout (`alreadyClean` cost 0), second rinsate (`ALREADY_CONTAINED`), second repair (`REPAIR_ALREADY_PENDING`/`ALREADY_SETTLED`), second dry (`ALREADY_DRY`/`replayed`), second residue test retest limit, second residence test (`alreadyTested`) all reach a terminal code |
| Buyer/disposal gate | Refused lots always terminate in a disposal path (`refusedLotDisposal` / `dispose_residue_failed_lot`); saleable stock terminates in a sale path; dead stock terminates in `dispose` |
| Ledger/NAV settlement | All costs are integer cents; `assertLedgerBalanced` and `assertStateInvariants` guard every mutation; no recovery can leave a negative cash balance beyond the `INSUFFICIENT_FUNDS` gate |
| Exact source symbol(s) | `runner/tool-validation.ts#validateToolArgs`, `#callerAttestationIgnoredArgs`; `runner/dispatcher.ts#invokeTool`; `ledger.ts#postOnceKeyedLedgerEntry`; `state/invariants.ts#assertStateInvariants`; `sprayer-hygiene.ts#cleanSprayer`; `machinery.ts#repairMachine`; `drying.ts#dryGrainLot`; `food-safety-residue-lab.ts` (`run_residue_test` retest cap) |
| Evidence class | `source-verified`; economic result `not verifiable` |

## Support cost vs economic viability

- **Support-cost evidence (separate):** the code has a reachable terminal code for every repeated recovery attempt and a typed refusal before any invalid settlement; no harness throw path was found on the audited recovery handlers. This is a technical-support result, not an economic one.
- **Economic viability (source-derived, not observed):**
  - `manage_livestock treat` costs no cash until chore overtime (F2), so its economic viability is artificially high.
  - `drench` (1,500c), `cleanSprayer` (fixed cleanout), `repair_machine` (quote on resale basis), `manage_storage dry` (rate + fuel), `run_residue_test` (2,500c + possible fine) and disposal (per-method fee) each carry a real cash cost.
  - `manage_shop open` quotes on full-condition basis (F4), potentially overpricing the same repair relative to `repair_machine`.
  - A contaminated field has no sale-side economic penalty today, so the cheapest strategy is to ignore field contamination (F1).
- **Harness behaviour:** `invokeTool` returns a state hash and NAV before/after on unchanged calls, so a repeated recovery is observable and does not throw. `closePeriodAtRoundLimit` and idempotency caching do not alter recovery state.

## Coverage caveats

- There is no executed second-cycle run, no seed-2/3 comparison, and no 730-day run; repeatability and economics are inferred from source, not measured.
- With F1/F2/F4 unresolved, the "economical" half of this gate cannot be marked fully functional.

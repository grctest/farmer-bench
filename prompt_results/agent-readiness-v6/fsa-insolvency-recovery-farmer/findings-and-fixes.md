# Findings and fixes

Re-derived on 2026-12-28 from current `src/` for `prompts/scenario-prompts/121-fsa-insolvency-recovery-farmer.md`.
Evidence class `source-verified` unless noted. No runtime probe was run, so no finding below rests on
dispatcher behaviour alone.

Severity: **Critical** = blocks the strategy or loses money; **High** = wrong consequential result;
**Medium** = strategy not operable or accounting inconsistent; **Low** = observability/schema/tooling.

---

## FSA-01 — Medium — Terminal settlement is harness-only; no agent-operable settlement or discharge

**Status:** still open, confirmed at its current symbol owners (matches the prompt's post-remediation note).

**Evidence (source-verified).**
- `terminalSettlementPayout` (`src/farmbench/engine/scoring.ts`) has exactly three non-test callers:
  `src/farmbench/tools/registry/finance.ts#get_insolvency_status` (read-only),
  `src/farmbench/season/attempt.ts#terminalSettlementPosting`, and its own definition.
- `terminalSettlementPosting` (`src/farmbench/season/attempt.ts`) builds a `ledgerEntries` array and
  `cashAfterCents` scalar, but has no `postLedgerEntry` call and returns only a manifest object
  (`AttemptSettlementManifest.terminalSettlement`). `executeAttempt` copies it into the manifest; the
  `FarmState.ledger` and `finance.cashCents` are never mutated.
- `get_insolvency_status` is read-only (`readOnly:true`, `advisoryOnly:true`) and discards the
  settlement's `settled`/`reason`.
- `debtDischarge` is called only inside the pure `insolvencyRecovery` fold; no writer clears
  `finance.debtCents` or `finance.termLoans`.
- Consequence: the season's terminal recovery is never executed by an agent call; a 365-day agent can
  reach the terminal condition and read the projection but cannot settle, discharge, or post it.

**Exact fix.**
- Add one engine writer, e.g. `settleInsolvency(state)` in `src/farmbench/engine/fsa.ts` (or
  `src/farmbench/engine/scoring.ts`), that (a) requires `bankruptcyReason(state) !== null`,
  (b) calls `terminalSettlementPayout`, (c) posts the balanced cash/capital_gains entries through
  `postLedgerEntry` with a stable once-key (`insolvency-settlement:<runId>`), (d) clears eligible
  liabilities in `state.finance`/`state.ledger` so `assertLedger` still holds, and (e) stamps a
  settlement marker.
- Route it from one owned caller: either `covenantsNight` in
  `src/farmbench/engine/finance/lending-night.ts` on the first terminal Night, or an explicit
  `settle_insolvency` finance tool in `financeToolEntries` (`src/farmbench/tools/registry/finance.ts`).
  Keep `get_insolvency_status` read-only.
- Make `terminalSettlementPosting` (`src/farmbench/season/attempt.ts`) call the same engine writer (or
  read its persisted marker) so the manifest and the engine cannot diverge.

**Positive regression scenario.** Seed 1, standard ruleset, createRun, 365-day horizon: force a
terminal state (e.g. `defaultedLoanId`), invoke `settle_insolvency` once → ledger balanced, `cash` and
liability accounts updated, `finance.debtCents === 0` where discharged, settlement marker present, state
hash advances exactly once.

**Negative regression scenario.** Invoke `settle_insolvency` on a solvent state → rejected, no postings;
invoke it twice on the same terminal state → second call returns the persisted outcome with no additional
ledger entry and an identical state hash. After settlement, `plant_field` / `borrow_operating_line` still
return `BANKRUPT` and `state` is reference-identical.

---

## FSA-02 — Medium — Liquidation recovery omits NAV asset buckets outside the five liquidation classes

**Evidence (source-verified).**
- `terminalSettlementPayout` (`src/farmbench/engine/scoring.ts`) builds `recoveriesCents` with only
  `cash` (+margin), `equipment` (machinery+automation+sensors), `land` (+waterRights), `livestock`,
  and `inventory` (inventory+growingCrops+perennialStands+receivables+prepaidExpenses+coopEquity+
  ecosystemCredits).
- `navAssetTotalCents(liquidation)` also includes `structures`, `apiary`, `weanedHeadPremium`,
  `environmentalQuality`, `npcCapacityAdjustmentCents` and `certificationNavCents` (all can be non-zero).
- Arithmetic consequence: with assets 100 (40 structures + 60 in-class), debt 80, the fold recovers 60,
  reports `remainingDebtCents: 20`, while `residualAssetsCents = 100 - 60 = 40` and
  `payoutCents = min(grossPayout=20, 40) = 20` — the owner is paid 20 while creditors remain unpaid 20
  and 40 of NAV asset value was never offered to liquidation.
- This is distinct from the asset-class ordering itself (documented behaviour, not re-reported).

**Exact fix.** In `src/farmbench/engine/scoring.ts#terminalSettlementPayout`, include every bucket that
`navAssetTotalCents` counts in `recoveriesCents` (map `structures`/`apiary`/`weanedHeadPremium` into an
equipment or a new class, and `environmentalQuality`/`npcCapacityAdjustmentCents`/`certificationNavCents`
into inventory/other), extending `src/farmbench/engine/fsa.ts#liquidationPriority` for any new class; or
assert `summary(recoveriesCents) === assetsCents` so a divergence is not silently paid to the owner.
Update the `get_insolvency_status` readout accordingly.

**Positive regression scenario.** On a terminal state whose `structures` and `apiary` buckets are
non-zero, `terminalSettlementPayout` recovers (or accounts for) all asset value: `recoveredCents` equals
`min(debtCents, assetsCents)` and when `remainingDebtCents > 0`, `payoutCents === 0`.

**Negative regression scenario.** A terminal state with debt ≤ five-class recoveries must be unchanged
(no double counting: `recoveredCents === debtCents`, `residualAssetsCents === assetsCents - debtCents`),
and asset totals must continue to reconcile via `reconcileNavBreakdown`.

---

## FSA-03 — Low — `get_insolvency_status` advertises unrelated arguments and `dry_run`

**Evidence (source-verified).** `get_insolvency_status` in
`src/farmbench/tools/registry/finance.ts` declares no `inputSchema`. The registry fallback
(`fallbackInputSchema` in `src/farmbench/tools/registry.ts`) emits a closed schema whose properties are
`days`, `fromDay`, `limit`, `mode`, `order_id`, `toDay`, `yearIndex`, `zone_id`, `dry_run` — unrelated
read-tool keys harvested from the shared vocabulary — while the handler `invoke: (state) => ...`
ignores every argument. `exportToolSchemas()` exposes that schema to providers.

**Exact fix.** Give the `get_insolvency_status` entry an explicit
`inputSchema: { type: 'object', additionalProperties: false, properties: {} }`, and avoid wrapping
read-only finance tools with `withDryRunEntries` in `src/farmbench/tools/registry.ts` (the
`DRY_RUN_DOMAINS` filter currently includes reads, which is where `dry_run` comes from).

**Positive regression scenario.** `exportToolSchemas()` for `get_insolvency_status` contains an empty
closed `properties` object and no `dry_run`; a call with `{days: 1}` returns `VALIDATION_ERROR`.

**Negative regression scenario.** A call with `{}` still returns `OK`; the provider-visible tool set and
all other finance tool schemas are byte-identical (capabilities hash unchanged).

---

## FSA-04 — Low — `get_fsa_payment` calculator mode is rejected by its closed schema

**Evidence (source-verified).** The `get_fsa_payment` description documents "Calculator mode
(baseAcres/rate/enrolled)". Its generated closed schema exposes
`crop_id, cursor, days, from_day, limit, mode, program_id, rate_card_id, to_day, year_index, zone_id,
dry_run` (plus camel aliases in `validationInputSchema`). Validating
`{ baseAcres, paymentRateCentsPerAcre, enrolled }` with `validateToolArgs` fails with
`must NOT have additional properties`; the handler's `numberArg(input,'baseAcres'…)` /
`input['enrolled']` path is therefore unreachable through the public dispatcher. ARC/PLC mode works via
`program_id` + `crop_id`.

**Exact fix.** Declare an explicit union `inputSchema` on the `get_fsa_payment` entry in
`src/farmbench/tools/registry/finance.ts` including the calculator keys (`baseAcres`,
`paymentRateCentsPerAcre`, `enrolled`) and the ARC/PLC keys (`programId`/`program_id`,
`crop`/`crop_id`/`commodity`, `spotCheck`, `yearIndex`), or remove the calculator mode from the
description and handler.

**Positive regression scenario.** `validateToolArgs` accepts `{baseAcres: 100,
paymentRateCentsPerAcre: 50, enrolled: true}` and the handler returns `calculatorOnly:true` with
`paymentCents = 5000`; an ARC/PLC call with `program_id`+`crop_id` still validates.

**Negative regression scenario.** An unknown key (e.g. `{baseAcres: 1, bogus: true}`) returns
`VALIDATION_ERROR`; no calculator or ARC/PLC call posts any ledger entry (tool stays advisory, Night
still owns settlement).

---

## FSA-05 — Low — `get_insolvency_status` drops settlement `settled`/`reason` and the window check

**Evidence (source-verified).** `get_insolvency_status` invokes
`terminalSettlementPayout(state, undefined, absoluteRunDay(...))`. Passing `liquidationDay: undefined`
forces `settled = true` (`terminalSettlementPayout`), so the 14-day `LIQUIDATION_WINDOW_DAYS` gate is
never evaluated, and the response returns `payoutCents` without `settled` or `reason`. An agent therefore
cannot tell the projection from an executed settlement. (After FSA-01 is fixed this becomes a rendered
projection rather than a settlement.)

**Exact fix.** In `src/farmbench/tools/registry/finance.ts#get_insolvency_status`, return
`settled`, `reason`, `liquidationWindowOpen` and `liquidationDay` from the chosen settlement call (add an
optional `liquidationDay` argument to the tool schema or use the terminal day), and only label
`payoutCents` as `projectedPayoutCents` while no settlement has been posted.

**Positive regression scenario.** A terminal state with no posted settlement returns
`settled:false`/`reason:'LIQUIDATION_WINDOW_CLOSED'` (or `projected:true`) and a separate
`projectedPayoutCents`; after the FSA-01 settle action posts, the readout flips to `settled:true`.

**Negative regression scenario.** A solvent farm still returns zeroed recovery/payout with
`advisoryOnly:true` and no `projected` marker; a terminal state with a settled marker does not change on
repeated reads (deterministic hash).


---

# Implementation status

Implemented and verified on 2026-12-31. Every finding below is **Implemented and verified**;
no finding in scope was left blocked.

## FSA-01 — Medium — Implemented and verified

**Status:** Implemented and verified.

**Files and symbols changed.**
- `src/farmbench/engine/scoring.ts#settleInsolvency` (new): engine writer that requires
  `bankruptcyReason(state) !== null`, runs `terminalSettlementPayout`, posts the balanced
  payout/debt-discharge entry through `postLedgerEntry` under the once-key
  `insolvency-settlement:<year>:<day>`, clears the discharged operating-line/accrued-interest/term-loan
  balances, stamps `finance.insolvencySettlement`, and calls `assertStateInvariants` on the result.
  A second call returns the persisted settlement with no new posting.
- `src/farmbench/engine/scoring.ts#bankruptcyReason`: returns `insolvency_settled` first once the
  settlement marker exists, so a settled terminal state stays terminal and frozen.
- `src/farmbench/engine/state/finance-state.ts#InsolvencySettlementRecord` + optional
  `FinanceState.insolvencySettlement` marker.
- `src/farmbench/tools/registry/finance.ts#settle_insolvency` (new finance tool, `order 36.6`):
  executes `settleInsolvency`; returns `PRECONDITION_FAILED`/`NOT_INSOLVENT` on a solvent state and
  `OK` with the persisted outcome on repeat calls.
- `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked`: `settle_insolvency` stays
  callable after termination (like `reflect`); every other mutation remains `BANKRUPT`.
- `src/farmbench/season/attempt.ts#terminalSettlementPosting`/`#applyTerminalSettlement`:
  read the persisted settlement marker so the attempt manifest and the engine cannot diverge and
  replay cannot post a second payout.

**Tests / evidence.**
- `tests/unit/engine/fsa-insolvency-recovery.test.ts`:
  - `FSA-01 terminal insolvency settlement > settling a terminal state posts once, discharges debt and stamps a marker`
  - `... > settling clears the discharged operating debt and keeps the ledger balanced`
  - `... > the tool rejects a solvent state and is idempotent through the dispatcher`
  - `... > attempt terminal posting defers to the engine settlement`
- `tests/unit/runner/bankruptcy-gate.test.ts` (stale fixture fixed to a state that satisfies
  `assertFinance`; read-tool assertions unchanged).

**Intentional behaviour change.** A terminal state remains terminal via the persisted
`insolvency_settled` reason even after discharged debt is cleared. The previously
`get_insolvency_status.payoutCents` projection moved to `projectedPayoutCents`; `payoutCents` is
the posted payout only.

## FSA-02 — Medium — Implemented and verified

**Status:** Implemented and verified.

**Files and symbols changed.**
- `src/farmbench/engine/scoring.ts#terminalSettlementPayout`: the recovery map now mirrors every
  bucket `navAssetTotalCents` sums (`structures`/`apiary`/`weanedHeadPremium` in `equipment`,
  `flower`/`environmentalQuality`/`npcCapacityAdjustmentCents`/`certificationNavCents` in
  `inventory`), clamps negative buckets to zero, and throws a `TypeError` if the mirrored buckets
  no longer sum to `navAssetTotalCents`.

**Tests / evidence.**
- `tests/unit/engine/fsa-insolvency-recovery.test.ts`:
  - `FSA-02 liquidation recovery covers every NAV asset bucket > structures are offered to creditors and no payout escapes unpaid debt`
  - `... > recovery never double counts when debt is smaller than the asset base`
- `tests/unit/engine/terminal-settlement-wiring.test.ts` unchanged and passing.

**Intentional behaviour change.** Forced recovery now includes structures, apiary, weaned-head
premium and the environmental/traceability adjustments; `payoutCents` is 0 while remaining debt > 0.

## FSA-03 — Low — Implemented and verified

**Status:** Implemented and verified.

**Files and symbols changed.**
- `src/farmbench/tools/registry/finance.ts#get_insolvency_status`: explicit closed
  `inputSchema: { type: 'object', additionalProperties: false, properties: {} }`.
- `src/farmbench/tools/registry.ts`: `TOOL_REGISTRY` and `exportToolSchemas` no longer wrap or
  advertise `dry_run` on read-only tools (`isReadTool`), matching the validation schema.

**Tests / evidence.**
- `tests/unit/engine/fsa-insolvency-recovery.test.ts`:
  - `FSA-03 get_insolvency_status schema > advertises an empty closed schema with no dry_run`
  - `... > rejects unrelated arguments through the dispatcher`
- Provider-tool-set changes captured by snapshot comparison: only `settle_insolvency` added
  (plus unrelated pre-existing registry drift); read tools lose the spurious `dry_run`.

## FSA-04 — Low — Implemented and verified

**Status:** Implemented and verified.

**Files and symbols changed.**
- `src/farmbench/tools/registry/finance.ts#get_fsa_payment`: explicit closed `inputSchema`
  declaring the calculator keys (`baseAcres`, `paymentRateCentsPerAcre`, `enrolled`) and the
  ARC/PLC keys (`programId`/`program_id`/`program`, `crop`/`cropId`/`crop_id`/`commodity`,
  `spotCheck`, `yearIndex`/`year`).

**Tests / evidence.**
- `tests/unit/engine/fsa-insolvency-recovery.test.ts`:
  - `FSA-04 get_fsa_payment calculator schema > accepts calculator and ARC/PLC keys and rejects unknown keys`

## FSA-05 — Low — Implemented and verified

**Status:** Implemented and verified.

**Files and symbols changed.**
- `src/farmbench/tools/registry/finance.ts#get_insolvency_status`: returns `settled`,
  `settlementReason`, `projected`, `projectedPayoutCents`, `liquidationDay` and
  `liquidationWindowOpen`; `payoutCents` is the posted payout only; `reason` remains the
  bankruptcy reason for backwards compatibility.

**Tests / evidence.**
- `tests/unit/engine/fsa-insolvency-recovery.test.ts`:
  - `FSA-05 settlement readout marks projections vs posted settlements > settled flips from false projection to true after settlement`
- `tests/unit/tools/bankruptcy-terminal-freeze.test.ts` and
  `tests/unit/engine/nav-liquidation-sales.test.ts` updated to the corrected projection contract.

## Documentation

- `lat.md/information-programs.md#Insolvency and support`,
  `lat.md/finance.md#Obligations, tax, and bankruptcy` and
  `lat.md/scoring.md#Optional NAV buckets and settlement posting` updated for `settleInsolvency`,
  the full-asset recovery, the `insolvency_settled` reason and the projection readout.
- `docs/reference/tools/*.json` was not regenerated (stale reference artifact, documented rather
  than regenerated per scope rules; it was already modified in the working tree before this pass).

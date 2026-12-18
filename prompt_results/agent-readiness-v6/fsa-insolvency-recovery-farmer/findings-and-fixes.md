# Findings and fixes

Ranking: **Critical / High / Medium / Low**. Each finding gives an exact file/symbol fix
and one positive plus one negative regression scenario. Evidence class is stated per
finding; runtime was **not re-probed** (no dispatcher probe authorized).

## Open findings

### FSA-01 (Medium) — terminal settlement is harness-only and the status tool is read-only; the strategy is not agent-operable

**Evidence class:** source-verified (static file/symbol trace; dispatcher path not re-probed).

**Current reality.** The four named helpers are live and correct, and the agent can read
the insolvency outcome, but there is no provider-visible **mutating** tool that performs
the terminal liquidation/discharge/recovery once:

- `src/farmbench/tools/registry/finance.ts:1775–1821` registers `get_insolvency_status`
  (order 36.5, phase `*`, `readOnly: true`). Its handler (1785–1819) calls
  `bankruptcyReason` and `terminalSettlementPayout` but returns the **unchanged** `state`;
  it only discloses `reason`, `liquidationOrder`, `recoveredCents`, `dischargedCents`,
  `remainingDebtCents`, `payoutCents`, `advisoryOnly: true`.
- The actual terminal computation is `src/farmbench/season/attempt.ts#terminalSettlementPosting`
  (197–229), called once at `attempt.ts:636` in `executeAttempt` when `navBasis === 'forced'`
  (634–635). It returns `{ settlement, ledgerEntries, cashAfterCents }` into the manifest
  (`AttemptSettlementManifest.terminalSettlement`, 188–190) but **never calls
  `postLedgerEntry`** and never mutates `state.finance.cashCents`. A search of
  `src/farmbench` finds no other caller of `terminalSettlementPosting` and no agent tool
  that posts liquidation/discharge (`declare_bankruptcy`, `liquidate`, `discharge_debt`,
  `settle_insolvency` do not exist).
- `lat.md/scoring.md` (line 29) documents this as "returning balanced ledger entries and
  the resulting cash; holding attempts post nothing", and `lat.md/finance.md#Obligations,
  tax, and bankruptcy` (line 65) documents the status tool as read-only. So the gap is
  between an agentic strategy and a harness-side projection, not an arithmetic bug.

**Impact.** An LLM playing the 365-day season can drive the farm to insolvency through
documented cash/payable conditions and observe the resulting reason/priority/recovery, but
it cannot invoke the terminal settlement. The "settle FSA payment priority, liquidation,
debt discharge and a terminal recovery **once**" step of this strategy has no tool-surface
action; it happens after the run in the harness.

**Exact fix (file/symbol).**

1. Add a new provider-visible, mutating tool group entry in
   `src/farmbench/tools/registry/finance.ts#financeToolEntries` (adjacent to
   `get_insolvency_status`, e.g. order 36.6), named `settle_insolvency` (domain `finance`,
   `action: 'settle_insolvency'`, `phase: '*'`, explicit `readOnly: false`, closed no-arg
   `inputSchema`). Its handler must:
   - re-derive `reason = bankruptcyReason(state)` and refuse with `PRECONDITION_FAILED`
     / `NOT_INSOLVENT` while `reason === null` (never trust a caller-supplied reason);
   - call `terminalSettlementPayout(state, undefined,
     absoluteRunDay(state.clock.yearIndex, state.clock.day))` once;
   - post the forced-basis payout through `src/farmbench/engine/ledger.ts#postLedgerEntry`
     using the balanced `{ cash debit, capital_gains credit }` pair currently returned by
     `attempt.ts#terminalSettlementPosting`, and update `state.finance.cashCents`;
   - persist a once-only completion key (e.g.
     `finance.insolvencySettlementKey`/`programsState.funds['insolvency_settled:<year>']`,
     validated in `src/farmbench/engine/state/invariants.ts#assertStateInvariants`) so a
     second call returns `SETTLEMENT_ALREADY_POSTED` and posts nothing;
   - return the same `TerminalSettlement` fields as the read-only tool plus the posted
     ledger entry ids.
2. Keep `get_insolvency_status` read-only and advisory (no change to its schema/behavior);
   it remains the pre-settlement disclosure path.
3. Optionally route `season/attempt.ts#terminalSettlementPosting` through the same engine
   posting helper so manifest projection and any live tool posting cannot diverge, while
   preserving "holding attempts post nothing".

**Positive regression scenario.** Seed `'3'`, `realism_v1`, full-field 365-day opening;
drive cash negative and hold until `bankruptcyReason === 'insolvent'` (three consecutive
negative-NAV Night closes). Call `get_insolvency_status` → expect the recorded reason,
non-empty `liquidationOrder`, and `advisoryOnly: true` with state hash unchanged. Then call
`settle_insolvency` once → expect `OK`, one balanced cash/capital_gains ledger posting,
`cashAfterCents === cashBefore + payout`, a persisted settlement key, and a second call
returning `SETTLEMENT_ALREADY_POSTED` with an identical state hash.

**Negative regression scenario.** A solvent farm (or a caller-supplied
`reason: 'insolvent'` argument) calls `settle_insolvency` → expect `NOT_INSOLVENT` /
`PRECONDITION_FAILED`, zero ledger entries, and an unchanged state hash. After a real
terminal settlement, call a mutating tool such as `borrow_operating_line` → expect
`BANKRUPT` (`reason` from `bankruptcyReason`) and no cash/debt mutation; call
`get_insolvency_status` → expect it still succeeds read-only.

**Related low-priority note (not a separate finding):** committed artifact
`docs/reference/scripted-year-baseline.json` declares `ruleset: standard` while the
current engine default is `realism_v1` (`run-config.ts:233`). This is outside this
strategy's terminal-settlement scope and is recorded in `verification.md`, not raised as
a finding.

## Resolved since prior audit

There is **no prior audit folder** for this scenario; these are the prompt's
post-remediation items re-verified against current `src/farmbench` (dated line numbers are
leads only). They are **not** re-reported as open, per the re-audit guard:

1. **All four named helpers re-opened and live** — confirmed source-verified:
   `src/farmbench/engine/fsa.ts#insolvencyRecovery` (257), `#liquidationPriority` (212),
   `#debtDischarge` (227), and `src/farmbench/engine/scoring.ts#terminalSettlementPayout`
   (1702). Live callers: `finance.ts#get_insolvency_status` (1789) and
   `season/attempt.ts#terminalSettlementPosting` (206, called at 636).
2. **Asset-class liquidation order is documented behavior, not a defect** — confirmed:
   `fsa.ts#liquidationPriority` orders `cash/equipment/land/livestock/inventory` 1..5
   (unknown → 99), and `lat.md/information-programs.md#Insolvency and support` (53–57)
   documents exactly that. The persona's "secured/FSA/unsecured" wording is not the
   implemented contract; no finding raised. See `stage-2-priority.md`.
3. **`get_insolvency_status` is now provider-visible and read-only over the same
   settlement/priority/discharge path** — confirmed: `financeToolEntries` order 36.5,
   `phase:'*'`, `readOnly:true` (1775–1784); admitted by `registry.ts#providerVisibleTools`
   (968–969) and exported with a closed no-arg schema by `#exportToolSchemas` (1157–1185);
   it computes `terminalSettlementPayout` and returns unchanged state (1785–1819).
4. **Trigger/freeze are state-derived and documented** — confirmed: `bankruptcyReason`
   (scoring.ts 1788) is the single authority; `isTerminatedCallBlocked`
   (`invoke-guards.ts:17`) freezes mutating tools with `BANKRUPT` while preserving
   read-only/`get_`/`reflect` access by design. Not findings.

The **still-open** item is FSA-01 above, confirmed at its current symbol owners:
`src/farmbench/season/attempt.ts#terminalSettlementPosting` (harness-only computation) and
`src/farmbench/tools/registry/finance.ts#get_insolvency_status` (read-only).

# Findings and fixes — co-op capital call and default

Re-derived from current working tree (git `4c62961e3` + uncommitted edits to the audited files). Prior audit snapshot `04d291f4c` is treated as a historical lead only. Every finding below is **source-verified**; no finding claims runtime success.

| ID | Severity | Class | One-line finding |
|---|---|---|---|
| F-01 | **High** | source-verified | Primary co-op observation discloses `schedule_coop_capital_call` as the next tool for an already-outstanding call; the correct action is `coop_capital_call`. |
| F-02 | **Medium** | source-verified | `pay_coop_call` clears the default's payable leg with a non-cash `accounts_payable`/`losses` posting, so paying the 5% write-down erases the full 10% call. |
| F-03 | Low | source-verified | Outstanding call id/amount/due day/deferral count live only on `get_upcoming_obligations`/notices, not on the primary `buildObservation` coop block. |
| F-04 | Low | source-verified | Design doc says co-op settlement is "a Night lending-pass step, not an agent tool", but two public settlement tools are registered. |

---

## F-01 — High — wrong next enabling tool on an outstanding call

- **Where:** `src/farmbench/engine/observe.ts#buildObservation`, coop block, lines 4539–4548: `const dueCall = state.scheduled.some(item => item.kind === 'coop_capital_call')`; `preferredTool = defaulted ? 'pay_coop_call' : cooldown > 0 ? 'join_coop' : dueCall ? 'schedule_coop_capital_call' : 'deliver_to_coop'`, with prerequisite "post the scheduled co-op capital call before its due day".
- **Why:** when the engine has already issued the day-30 call, the agent is told to schedule it again. `schedule_coop_capital_call` refuses with `CALL_ALREADY_SCHEDULED` (`src/farmbench/tools/registry/finance.ts` lines 2441–2458). The actual pay/defer tool, `coop_capital_call`, is never disclosed as the next step on this surface, so recoverability depends on the agent discovering it from the registry or a deferral notice. The alert surface is correct (`observe-alerts.ts#NOTICE_TOOL_BY_CODE` lines 4453–4455), so this is a contradictory observation, not a missing tool.
- **Exact fix:** in `observe.ts#buildObservation`, change the `dueCall` branch to `? 'coop_capital_call'` and its prerequisite to `'pay or defer the scheduled co-op capital call with coop_capital_call before its due day'`. Keep the `defaulted` → `pay_coop_call`, cooldown → `join_coop`, no-call → `deliver_to_coop` branches unchanged. `validateRegisteredToolReference` already checks the tool exists.
- **Positive regression:** with one share and `clock.day === 30`, run the Night sweep then `buildObservation`; assert `coop.enablingTool === 'coop_capital_call'` and that `coop.prerequisite` mentions pay/defer, not post/schedule. Then dispatch `coop_capital_call` and assert one `coop_equity`/`cash` posting and no `CALL_ALREADY_SCHEDULED`.
- **Negative regression:** with no co-op call scheduled, assert `enablingTool === 'deliver_to_coop'`; with a default marker, assert `pay_coop_call`; during rejoin cooldown, assert `join_coop`. All three must remain unchanged.

## F-02 — Medium — payable leg discharged without cash

- **Where:** `src/farmbench/tools/registry/finance.ts#pay_coop_call` lines 2617–2698 uses `debtCents = outstandingCoopCallDebtCents(state)`, which counts only funds keyed `coop_call_default_cents*` (`coop-system.ts#coopCallDebtKey` line 190–192, `#outstandingCoopCallDebtCents` lines 342–351) — i.e. the 5% write-down, not the 5%-of-equity payable posted at `coop-system.ts#applyCoopCallDefault` lines 246–263. It then calls `coop-system.ts#settleDefaultedCoopCallPayables` (lines 357–409), which credits `losses` and debits `accounts_payable` with **no cash leg**.
- **Why:** on one 100,000-cent share, default posts a 500-cent write-down and a 4,500-cent payable. `pay_coop_call` debits cash only 500 cents, restores 500 cents of equity, and then wipes the 4,500-cent liability with a bookkeeping reversal. The member clears a 10,000-cent call for 500 cents of cash. NAV, covenants and the payable wall improve without a matching cash outflow. This is a cash-flow/economic gap on the instrument itself, not a cross-domain effect.
- **Exact fix (choose one, make it explicit):** (a) in `registry/finance.ts#pay_coop_call`, set `recoverableCents = coopDefaultExposure(state).debtCents` (the published `restorable + payable` total), require `cashCents >= recoverableCents`, post `coop_equity` debit / `cash` credit for both legs, and only then zero the debt and payable funds; or (b) if the published policy is that the default penalty is solely the 5% write-down, delete the payable posting in `coop-system.ts#applyCoopCallDefault` lines 246–263 and the corresponding `coop_call_payable` markers/funds, and document that `COOP_CALL_DEFAULT_EQUITY_PCT` is the whole loss. Do not leave both a payable liability and a no-cash clearing path.
- **Positive regression:** default one share, assert `accounts_payable` balance +4,500 and `coop.equityCents` 99,500; call `pay_coop_call` with sufficient cash, assert cash falls by the full recoverable amount, `coop.equityCents` returns to 100,000 (or stays at policy level under option (b)), `accounts_payable` returns to its pre-default balance and no `coop_call_payable` marker remains.
- **Negative regression:** with a default on record but cash below the full recoverable amount, assert `INSUFFICIENT_FUNDS`, unchanged cash/equity/payable and no `COOP_CALL_PAID` notice; a second `pay_coop_call` after a successful payment returns `NO_DEFAULT`.

## F-03 — Low — call facts absent from the primary observation surface

- **Where:** `src/farmbench/engine/observe.ts#buildObservation` coop block lines 4558–4580 publishes `equityCents`, `valueCents`, `membershipShares`, `capitalCallCents` (cumulative *paid*), standing, enabling tool, cooldown and retained margin, but no outstanding-call id, amount, due day or deferral count.
- **Why:** the agent must call `get_upcoming_obligations` (which now adds `coopDefaultExposure` with `callIds`, `unpaidCents`, `deferrals`, `debtCents` at `registry/finance.ts` lines 1172–1188) and read notice message text to learn the deferral count. The facts exist and are reachable, so this is a discoverability cost, not an impossibility.
- **Exact fix:** add a bounded `outstandingCall` field to the coop block derived from `state.scheduled.find(kind === 'coop_capital_call')` plus `coopCallDeferrals(state, id)` and `COOP_CALL_DEFERRAL_CAP`: `{ id, amountCents, dueDay, dueYearIndex, deferrals, cap, enablingTool: 'coop_capital_call' }`, omitted when no call is outstanding. Reuse `validateRegisteredToolReference` for the tool field.
- **Positive regression:** after day-30 issue, assert `coop.outstandingCall.amountCents === 10000`, `dueDay === 44`, `deferrals === 0`; after three `coop_capital_call defer:true` calls, assert `deferrals === 3` and `dueDay === 65`.
- **Negative regression:** with no co-op call in `state.scheduled`, assert `coop.outstandingCall` is absent; after payment, assert it is absent and `capitalCallCents` reflects the paid call.

## F-04 — Low — design doc describes a tool-free settlement path

- **Where:** `lat.md/community-welfare.md#Cooperatives` line 37: "Settlement is a Night lending-pass step, not an agent tool"; current source registers `coop_capital_call` and `schedule_coop_capital_call` (and `pay_coop_call`) in `src/farmbench/tools/registry/finance.ts` orders 36.2/36.25/36.35, with provider schemas via `schemaWithExtraArgs`.
- **Why:** an agent reading the design doc will not expect a public pay/defer tool and may wait for the Night sweep, taking the default instead. The source is authoritative for this audit; the doc is stale.
- **Exact fix:** in `lat.md/community-welfare.md#Cooperatives`, replace the sentence with one stating that the engine issues and the Night lending pass settles due/overdue calls, while `coop_capital_call` (pay/defer) and `schedule_coop_capital_call` are registered public actions sharing the same `COOPCALL-ENGINE-<year>` id and ledger posting. No source change is required. (This audit did not modify any doc.)
- **Positive regression:** a doc-vs-registry check finds both tool names in the co-op paragraph and no "not an agent tool" claim.
- **Negative regression:** the paragraph still states that day-30 engine issue, 14-day notice, 5% capped write-down and the `coop_equity` ledger parity invariant are Night-owned.

---

## Resolved since prior audit

Prior report snapshot `04d291f4c` (historical). Cross-checked against current working tree; none of these are re-reported as open.

| Prior ID | Prior claim | Current status (source-verified) |
|---|---|---|
| COOP-A (High) | Defaulted call not a NAV liability | **Resolved** — `coop-system.ts#applyCoopCallDefault` lines 246–263 post `losses` debit / `accounts_payable` credit for `callCents - writeDownCents`; `scoring.ts#outstandingObligationsCents` line 1559 includes the `accounts_payable` balance. Remainder cash-flow issue is F-02, a different defect. |
| COOP-B (Medium) | Call can default seven days early | **Resolved by interpretation** — `coop-system.ts#settleOverdueCoopCalls` line 429 requires `deferrals > COOP_CALL_DEFERRAL_CAP` (fourth due date after three deferrals); `settleDueCoopCapitalCalls` emits a deduplicated `DEFERRAL_CAP_REACHED` notice at the cap and the item is removed in the same pass. The counter reaches 4 only at default time; no fourth deferral is granted. |
| COOP-C (Medium) | Payment restores more equity than was written down | **Resolved** — `registry/finance.ts#pay_coop_call` line 2618 now uses `outstandingCoopCallDebtCents`, which equals the write-down balance, not the full call. The opposite concern (payable cleared for free) is F-02. |
| COOP-01 | `coop_capital_call` without an outstanding call | **Resolved** — `NO_OUTSTANDING_CALL` with `enablingTool: schedule_coop_capital_call` (`registry/finance.ts` lines 2256–2266); code registered in `tool-codes.ts`. |
| COOP-02 | Second call per year | **Resolved** — `CALL_ALREADY_SCHEDULED` (`registry/finance.ts` lines 2441–2458) plus the engine guard key and shared `COOPCALL-ENGINE-<year>` id (`coop-system.ts` lines 127–143). |
| COOP-03 | Deferral unbounded | **Resolved** — `COOP_CALL_DEFERRAL_CAP = 3`, per-call funds key, `DEFERRAL_CAP_REACHED` on the fourth attempt (`registry/finance.ts` lines 2267–2282). |
| COOP-05 | Day-365 call stranded | **Resolved** — absolute-day shift `(year*365 + day - 1 + 7)` in both deferral paths produces `dueYearIndex = floor(shiftedAbsolute/365)`. |
| (standing note) | COOP-04 deferral count/enabling tool unobserved | **Partially resolved** — `get_upcoming_obligations.coopDefaultExposure` now publishes `deferrals` and notice codes map to the correct tools, but the primary coop observation's enabling tool is wrong (F-01) and its call facts are absent (F-03). |

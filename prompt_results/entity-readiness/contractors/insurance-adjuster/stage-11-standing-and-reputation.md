# Stage 11 — Standing and reputation

**Stage verdict: Not functional (standing-neutral by design, explicitly flagged).** No claim, denial, appeal outcome or non-crop payout writes a counterparty standing or reputation band. Only the indirect cash effect on `get_standing`'s financial inputs exists.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| No insurance handler writes standing, reputation or credit-rating state | source-verified | `tools/registry/insurance.ts:57-878`; `engine/insurance-engine.ts:1-703`; `engine/non-crop-insurance.ts:1-729`; `engine/finance/insurance-night.ts:1-277` contain no `applyRatingEvent`, `standing`, `reputation`, or `community` writes |
| `get_standing` derives standing from cash/debt/operating line only | source-verified | `tools/registry/observe.ts#get_standing` :1127-1150 (`standingRating({cashCents,debtCents,operatingLineCents})`) |
| Reputation report is a read of existing reputation state, unaffected by claims | source-verified | `tools/registry/observe.ts:1146`; `engine/state/invariants-community.ts#assertReputation` validates but is not written by insurance |
| Insurance fraud does not lower standing; it only posts a fine and notice | source-verified | `engine/finance/insurance-night.ts:130-175` (no standing/rating call) |
| Denied/lapsed claims have no reputational consequence | source-verified | `tools/registry/insurance.ts:409-453` (APPEAL_DENIED returns state unchanged), :788-815 (CLAIM_DENIED returns state unchanged) |
| Cash inflows from claims can indirectly move the standing band | source-verified | `get_standing` cash input at `observe.ts:1133-1137`; claim cash posting at `insurance.ts:479-482,837-842` and `insurance-engine.ts:306-309` |

## Complete end-to-end trace

- **Public tool/action + exact schema:** `get_standing` (`phase:'*'`), `get_insurance_status`, all claim tools. No standing argument is accepted by any insurance handler.
- **Registration / availability predicate:** `get_standing` registered in `observeToolEntries`, phase `*`; insurance tools M/A/E.
- **Handler:** `observe.ts:1127-1150`; `insurance.ts:67-876`.
- **Engine mutation:** none for standing/reputation; only cash/ledger mutations that are inputs to `standingRating`.
- **Scheduler / Night caller:** none for standing; Night fraud pass posts a fine only.
- **Persisted state + invariants:** `assertReputation` (`invariants-community.ts`) guards reputation but insurance never writes it.
- **Observation / alert:** `state.notices` includes denial/lapse codes; `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:1495-1547`) maps no insurance code to a standing or remedy tool.
- **Ledger / NAV settlement:** claim cash affects NAV and the cash input to standing; no separate reputation settlement.
- **Exact source symbols:** `TOOL_REGISTRY` → `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → insurance handlers → `postLedgerEntry`/`accountBalanceCents` → `get_standing`/`buildObservation` → `scoreFarmRun` → `assertStateInvariants`.

## Gate assessment

- **Exposed — PASS** for `get_standing`.
- **Reachable — PASS.**
- **Executed — PASS for cash-driven standing; no claim-specific execution.**
- **Effective — NOT APPLICABLE:** no standing variable is intended to change in the shipped implementation.
- **Observable and recoverable — PARTIAL:** standing is observable but a denial does not disclose a reputational consequence because none exists.
- **Settled and durable — PASS for the absence of reputation writes.**
- **Repeatable and economical — NOT VERIFIED.**

## Finding links

- **IA-09 (Medium):** discovery gap — no named counterparty and no standing/reputation band; the relationship is explicitly standing-neutral. No fix is proposed to invent a cosmetic reputation effect; the fix is to disclose the neutrality in the tool description/status readout.

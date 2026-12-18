# Observation delta integrity - agent-readiness audit

Lens: `observationDelta` reports only real notice/work-order/cash changes that
reconcile to `buildObservation`.
Persona: an AI agent playing a full 365-day season through the public tool
surface, capturing `get_observation` before and after a cash-and-notice-producing
action, feeding both views to `observationDelta`, and reconciling every count and
currency delta against the `changes` sets.

**Verdict: NOT READY for the delta contract; the full-view `get_observation` path is READY.**
`get_observation` is registered, routed and callable, and the full view publishes
notice/work-order counts, cash, debt, operating line and NAV. But delta mode is
not exposed end-to-end: `mode` is dropped from the generated `get_observation`
schema and is rejected by the dispatcher's own argument validation, while the
dispatcher still applies the delta projection to the rejection payload. The
delta itself also does not reconcile cleanly: `noticeCountDelta` needs an extra
`noticesDroppedDelta` term, notice `removedIds` mixes real removals with
100-notice-cap evictions (and evicted notices can reappear as `added`), and NAV
changes disappear when either side lacks `navCents`.

No probe was run. Per the operator brief this is a static audit: the fixed-seed
`--seed 1` probe is replaced by file/symbol-level live-caller chains. Evidence
labels used below: **source-verified** = read in this checkout; **doc-pinned** =
claimed by a `lat.md` document; **test-pinned** = asserted by an existing test
file read statically; **runtime-probed** = none.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | Tool is registered and routed; `mode` is not in the schema and is rejected by validation. |
| 2 | Baseline view | [02-baseline-view.md](02-baseline-view.md) | Notice/work-order counts, cash, debt and NAV are all present in the full view. |
| 3 | State mutation | [03-state-mutation.md](03-state-mutation.md) | `end_phase` is a real single-call mutation (tick, cash, notices, orders); repair/sale chains also qualify. |
| 4 | After view | [04-after-view.md](04-after-view.md) | Same day selects delta, but the delta is untagged and only covers a subset of the contract. |
| 5 | Count reconciliation | [05-count-reconciliation.md](05-count-reconciliation.md) | Work orders reconcile; notices do not (cap eviction + dropped term). |
| 6 | Currency reconciliation | [06-currency-reconciliation.md](06-currency-reconciliation.md) | Cash/debt exact; NAV conditional and basis-blind; no posting evidence in delayed mode. |
| 7 | No-change case | [07-no-change-case.md](07-no-change-case.md) | No deltas for compared fields; new day returns the full view. Minor naming traps. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No committed delta probe; delta is read-only and effectively unwired from the public surface. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list.

## Reading scope

Design docs: every non-test `lat.md` document plus the root `README.md`, as the
prompt requires - in particular `lat.md/tools.md#Observations`,
`lat.md/runner-internals.md#Observation and result caching` and
`lat.md/finance.md#Night settlement`. Code: `src/farmbench/engine/observe.ts`,
`observe-views.ts`, `observe-alerts.ts`, `runner/dispatcher.ts`,
`runner/dispatcher-transcript.ts`, `runner/tool-validation.ts`,
`tools/registry.ts`, `tools/registry/observe.ts`, `runner/observability.ts`,
`providers/session.ts`, `providers/conversation.ts`, `runner/delegation.ts`,
`engine/phase-advance.ts`, `engine/tick.ts` and the existing delta tests under
`tests/unit/`.

## Cross-cutting summary

- **Exposed?** Registered (`tools/registry/observe.ts#observeToolEntries`, order 0), assembled (`tools/registry.ts#TOOL_REGISTRY`), provider-visible (`tools/registry.ts#providerVisibleTools`), phase `'*'`. Delta mode is *not* exposed.
- **Reachable?** Full view yes. Delta: no - `mode` is filtered out of the provider schema by `tools/registry.ts#readToolArgKeys` and rejected by `runner/tool-validation.ts#validateToolArgs`; the only delta projection runs after that rejection (`runner/dispatcher.ts#invokeToolDispatch`).
- **Functional?** Full view publishes real state. Delta projects real fields, but notice changes are cap-distorted, work-order changes are clock-noisy, and NAV deltas can vanish.
- **Reconciles?** Work-order count yes; notice count only with the undocumented dropped term; finance exact for the four fields when both sides are present.
- **Settles?** The delta is read-only; it never posts, moves cash or changes state. No settlement authority is at stake - the defect is decision input, not money.

# Stages 1-2 - Orientation and trigger

Lens: does the agent see a terminal/bankrupt status, and is bankruptcy surfaced when
`bankruptcyReason` fires?

## Stage 1 - Orientation

**What the agent can see while solvent.** `get_insolvency_status`
(`src/farmbench/tools/registry/finance.ts:1657-1690`) is the dedicated read: it returns
`insolvent`, `reason`, `navCents`, a forced-basis liquidation order and recovery. It is
registered `phase: '*'`, `readOnly: true`. `get_credit_status` (`finance.ts:1141`) and
`get_lender_status` (`finance.ts:1379`) report default/enforcement markers.

**What the agent sees after bankruptcy.** `availableTools` returns `[]`
(`src/farmbench/runner/dispatcher.ts:1632-1634`), and the provider tool list and loop use it
(`src/farmbench/providers/prompt.ts:329`, `644`, `1066`;
`src/farmbench/providers/session.ts:598`, `1172`). The loop therefore terminates on the empty
list, so the agent can never call the one tool that publishes the reason after the reason
exists. `Observation` has no bankruptcy field (`engine/observe.ts`), and
`get_credit_status`/`get_lender_status` do not publish `bankruptcyReason`
(`finance.ts:1348`, `1627-1646`). See BF-03/BF-05.

## Stage 2 - Trigger

**What the code does.** `bankruptcyReason` (`scoring.ts:1817-1838`) returns the first of
`loan_default`, `payment_failure_cascade`, `insolvent` (3 insolvent days) or
`persistent_negative_cash` (cash < -200000, line exhausted, 5 negative days). It is the single
authority: `isBankrupt` wraps it, scoring, observation NAV basis and the dispatcher all consult
it.

**Surfacing.** The reason is surfaced by `get_insolvency_status` while the tool list is
non-empty, and by the forced-window deadline in the observation (a named deadline is emitted
when bankruptcy has been reached or is one day away - `forcedWindowDeadline`,
`scoring.ts:1852-...`, published through `engine/observe.ts`). The reason string itself is not
in the observation.

**Verdict.** The trigger is authoritative and shared. The post-trigger visibility is the gap
(BF-03).

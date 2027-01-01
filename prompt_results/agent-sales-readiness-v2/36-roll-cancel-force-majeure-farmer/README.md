# Prompt: The roll cancel force majeure farmer

Audit report for `prompts/sales-prompts/36-roll-cancel-force-majeure-farmer.md`, re-derived from the current tree and a fixed-seed `--seed 1` dispatcher probe on 2026-12-29.

## Verdict (updated 2026-12-31)

**Agent-ready. Every finding from the 2026-12-29 audit is now implemented and verified.**

- `roll_forward_contract` accepts the natural `{contractId, deliveryDay}` call (F-01); callers can no longer discount the roll or cancellation fee, even inside the published band (F-04); a past delivery day returns `rolledToNextYear` (F-08).
- `get_observation` publishes signed contract rows in `sales.contracts.contracts` (F-02).
- Force-majeure relief is evidence-gated and now scoped: a filing records its delivery window, covers only contracts whose delivery day falls inside it, and expires when the window closes; a single non-trafficable field no longer clears the multi-day weather gate (F-03).
- Relief reconciliation uses the same cash/accounts-payable guard as cancellation, so it can no longer overdraw cash (F-05).
- `get_force_majeure` and `get_contract_terms` advertise `file_force_majeure` and the evidence state (F-06); the dead positive-spread cancel branch is gone (F-07); `claim_force_majeure` returns the expected `reconciliationCents`.

The original audit evidence is retained below for provenance; the 2026-12-31 implementation section and `verification.md` record the post-fix evidence.

## Original audit verdict (2026-12-29)

**Conditionally agent-ready — the priced roll, spot-buyback cancel and evidence-gated relief are live, settle real cash, and consume the published fee bands, but the roll tool's published schema demands an argument its handler never reads, and open contracts never appear in the observation.**

- `contractRollOutcome`, `contractCancelOutcome` and `forceMajeureClaimStatus` are **not** advisory dead code: each has a live registry caller that mutates state and (for roll/cancel/relief) posts a real cash debit.
- The suspected "advisory-only fee band" seam is **not** advisory: `CONTRACT_FEE_BANDS` feed the live sign, roll, cancel and relief-reconciliation postings, and the seed-1 probe shows the cash leaving the account.
- The force-majeure evidence gate **does** block relief: caller booleans are ignored, an unfiled claim returns `CLAIM_DENIED`, and a filed record with state-derived zero-trafficability evidence grants relief that posts a 12.5 c/bu reconciliation debit at delivery.
- The blocker for a clean pass is **reachability of the roll tool**: `REQUIRED_TOOL_ARGS.roll_forward_contract` demands `positionId`/`position` while the handler reads `contractId`, so a natural `{contractId, deliveryDay}` call is rejected `VALIDATION_ERROR`. A workaround (`contractId` plus a dummy `positionId`) succeeds.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors resolved | 8/8 (0 missing) |
| Cited `lat.md` anchors | 3/3 resolved |
| Live caller chain for every prompt-named helper | yes (see [verification.md](verification.md)) |
| Fixed-seed `--seed 1` dispatcher probe | executed through day 365 evening (tick 1458), 0 thrown errors |
| Roll via public surface | `contractId`-only => `VALIDATION_ERROR` (schema requires `positionId`); `contractId`+`positionId` => `OK`, fee 400c posted |
| Cancel via public surface | `OK`, buyback floored at contract price, 1,250c fee posted, status `cancelled` |
| Force majeure | denied without evidence (`CLAIM_DENIED`); granted with filed record => `relieved`; 1,250c reconciliation posted at delivery |
| Caller-supplied contract price | rejected (`VALIDATION_ERROR`) |
| Caller-supplied in-band fee override | accepted on roll (3c/bu vs published 4c/bu midpoint) |
| Value landed in cash | roll -400c, cancel -1,250c, relief -1,250c; season end cash 9,951,850c, NAV 22,197,550c |

## Report contents

- [01-orientation.md](01-orientation.md) — do observation and market reads expose contract state, fee bands and claim evidence?
- [02-outcome-helpers.md](02-outcome-helpers.md) — live callers for `contractRollOutcome`, `contractCancelOutcome`, `forceMajeureClaimStatus`
- [03-fee-bands.md](03-fee-bands.md) — are `CONTRACT_FEE_BANDS` charged to cash or quoted only?
- [04-roll.md](04-roll.md) — does `roll_forward_contract` change state and pay the roll fee?
- [05-cancel.md](05-cancel.md) — does `cancel_forward_contract` apply a spot buyback and penalty?
- [06-force-majeure.md](06-force-majeure.md) — does `claim_force_majeure` reject without evidence and grant with it?
- [07-dispatcher-probe.md](07-dispatcher-probe.md) — the seed-1 probe of all three tools
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — does a full 365-day year land the value in cash/NAV?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes
- [verification.md](verification.md) — source anchor, caller-chain and test verification

Probe artifacts: [run/probe-roll-cancel.ts](run/probe-roll-cancel.ts) and [run/probe-roll-cancel.output.txt](run/probe-roll-cancel.output.txt).

## Evidence classes

- `runtime-probed` — observed in the fixed-seed `--seed 1` dispatcher probe (`bun prompt_results/agent-sales-readiness-v2/36-roll-cancel-force-majeure-farmer/run/probe-roll-cancel.ts`).
- `source-verified` — resolved against the current `src/` tree, with the live-caller chain checked.
- `documented` — stated in `lat.md` / `README.md`.

## Method

- 365-day season on seed `1`. The clock advances through the engine's real `endPhase` on the `markets` system (the only caller of `settleDueForwardContracts`) with `validate:false`, matching the 34/35 seed-1 probes.
- Every agent read and mutation goes through `invokeTool` / the public dispatcher.
- One probe fixture is explicit: a field is marked non-trafficable before `file_force_majeure`, because field trafficability is normally written only by the agronomy system (which makes a full 365-day run ~1.3 s/tick). The public `file_force_majeure` tool then derives `zeroTicks` from that state.
- Current source anchors were checked for file presence, symbol presence, export status and live callers across `src/`.

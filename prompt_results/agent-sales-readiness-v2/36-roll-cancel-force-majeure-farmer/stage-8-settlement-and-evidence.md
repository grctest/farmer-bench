# Stage 8 — Settlement and evidence

Design intent: a fixed-seed year must show fees and relief landing in cash/receivables.

**Status: cash effects are real; relief cash is deferred and unproven by reference. (source-verified + committed-artifact)**

Roll and cancel post cash immediately: roll `feeCents` via `marketing`/`cash` (`advanced-systems.ts:1069-1086`), cancel `netCents` via `cash`/`marketing` (`:1201-1239`). Force-majeure relief changes contract status at claim time (`:1345-1368`) and posts `forceMajeureReconciliationCents` to cash only when the relieved contract comes due at Night (`marketing-contracts.ts:945-1004`). These are state mutations, not notices.

`docs/reference/scripted-year-baseline.json` has 12 mechanic scenarios but no roll/cancel/claim case; neither `advancedSystemsToolEntries` nor the reference generator asserts fee cash deltas or relief reconciliation.

**Finding (medium, source-verified):** without a reference case, a regression that stops charging roll/cancel fees or stops the Night reconciliation would not be caught. Fix: add a seed-1 `contract_relief_actions` scenario asserting (a) cash delta `= -rollFeeCents` on roll, (b) cash delta `= netCents` on cancel, (c) `CLAIM_DENIED` without evidence and `OK` with it, (d) a `FORCE_MAJEURE_RECONCILIATION` notice at Night.

**Probe note:** no dispatcher run was executed; no runtime cash delta is claimed.

Live chain: `roll_forward_contract` (`:1000`) → fee ledger (`:1069`); `cancel_forward_contract` (`:1147`) → net ledger (`:1201`); `claim_force_majeure` (`:1292`) → relieved status (`:1345`) → Night reconciliation (`marketing-contracts.ts:956`).

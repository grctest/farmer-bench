# Stage 8 — Settlement and evidence

**Status: cash effects are real; relief cash is deferred and unproven by reference.**

Roll and cancel post cash immediately: roll `feeCents` via `marketing`/`cash` (`advanced-systems.ts:1069-1086`), cancel `netCents` via `cash`/`marketing` (`:1201-1239`). Force-majeure relief changes contract status at claim time (`:1345-1368`) and posts `forceMajeureReconciliationCents` to cash only when the relieved contract comes due at Night (`src/farmbench/engine/marketing-contracts.ts:945-1004`). These are state mutations, not notice-only results.

`docs/reference/scripted-year-baseline.json` has no roll/cancel/claim scenario (nearest contract case is `futures_options_settlement` at `:95`); neither `advancedSystemsToolEntries` nor the reference generator asserts the fee cash deltas or the relief reconciliation.

**Finding (medium, source-verified):** without a reference case, a regression that stops charging the roll/cancel fee or stops the Night reconciliation would not be caught. Fix: add a seed-1 `contract_relief_actions` scenario asserting (a) cash delta equals `-rollFeeCents` on roll, (b) cash delta equals `netCents` on cancel, (c) `CLAIM_DENIED` without evidence and `OK` with it, and (d) a `FORCE_MAJEURE_RECONCILIATION` notice at Night.

**Probe note:** no fixed-seed dispatcher probe was completed in this audit; no runtime cash delta is claimed.

Live-caller chain: `roll_forward_contract` (`:1000`) → fee ledger (`:1069`); `cancel_forward_contract` (`:1147`) → net ledger (`:1201`); `claim_force_majeure` (`:1292`) → relieved status (`:1345`) → Night reconciliation (`marketing-contracts.ts:956`). Source-verified, not runtime-probed.

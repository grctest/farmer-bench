# Stage 7 — Dispatcher probe

Question: call all three tools under `--seed 1` and confirm each mutates state or posts a payable.

## What works

- **source-verified** `roll_forward_contract` mutates the contract and posts a fee (or refuses on funds).
- **source-verified** `cancel_forward_contract` mutates the contract status and posts spread + fee.
- **source-verified** `claim_force_majeure` mutates the contract status to relieved and appends a notice on a granted claim, or leaves state unchanged on denial.
- **source-verified** All three are registered in `advanced-systems.ts` and reachable through the dispatcher (`markets` domain).

## What is missing

- **source-verified** No runtime probe was executed here; the mutation/posting claims are read from the handlers. A seeded probe would need an open contract in the opening state, which the standard scenario does not obviously provide (contracts start empty), so the agent must first sign one.
- **source-verified** On a denied claim the state is returned unchanged but the result does not include an enabling tool for the missing evidence (it does include the detail text and `ignoredArgs`).

Fix: add `enablingTool` (`file_force_majeure` or `schedule_inspection`) to a denied claim.

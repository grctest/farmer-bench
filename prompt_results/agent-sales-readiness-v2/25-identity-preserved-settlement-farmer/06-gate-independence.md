# Stage 6 — Gate independence

Question: fail each gate in turn; every failure must block the premium, not just warn.

## What works

- **source-verified** `specialtyIdentityGates` computes each gate independently and `allMet` ANDs
  them (`specialty-contracts.ts:1212-1262`). Settlement refuses whenever `gates.allMet` is false
  (`markets-specialty.ts:1163`), and `passedSpec` is exactly `usesPersistedGates && gates.allMet`
  (`markets-specialty.ts:1232`), so the premium leg cannot be reached with any single gate false.
- **source-verified** Each gate maps to a distinct persisted source:
  | Gate | Source | Failure mode |
  |---|---|---|
  | approvedSku | seed-lot product id / persisted SKU + variety record | fails when SKU unknown or corn_early without sample |
  | isolation | `record_isolation` or persisted lot/field identity | fails when distance absent or < 50 m |
  | cleanout | sprayer cleanout + bin prep on the field | fails when hours < required |
  | offType | seed-lot purity | fails when > 2% |
  | refuge | seed-lot refuge acres vs field acres | fails when < 20% |
  | audit | seed-lot trait licence / persisted audit flag | fails when saved trait seed |
- **source-verified** Gate independence is preserved on the canola diversion path only deliberately: it bypasses the refusal but pays the failed-lot price and echoes `identityFailures`
  (`markets-specialty.ts:1210-1211`).

## What is missing for an agent

- **source-verified** There is no per-gate remediation guidance beyond `enablingTool: 'sample_lot'`.
  Isolation, off-type, refuge and audit are not fixable by sampling; the agent needs to know that
  isolation is fixed by `record_isolation`, cleanout by `manage_sprayer clean` plus bin prep, and
  refuge/SKU by ordering compliant seed (`order_input`).

Fix: include per-failed-gate enabling tools in the refusal payload.

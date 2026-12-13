# Stage 7 - Dispatcher probe

**Question:** call all three tools under `--seed 1` and confirm each mutates state or posts a payable.

**Not run** - this batch's rules forbid dispatcher probes. The source-level answer for each tool:

| Tool | Mutates state | Posts cash | Posts payable |
| --- | --- | --- | --- |
| `roll_forward_contract` | yes: `priceCentsPerUnit`, `deliveryDay`, `deliveryYearIndex` (`src/farmbench/tools/registry/advanced-systems.ts:1426-1443`) | yes: roll fee (`:1391-1408`) | no |
| `cancel_forward_contract` | yes: status `cancelled` plus notice (`:1776-1818`) | yes: spread leg + fee leg (`:1723-1775`) | no |
| `claim_force_majeure` | yes: status `relieved` plus notice (`:1880-1912`) | no at claim time; fee later at delivery (`src/farmbench/engine/marketing-contracts.ts:1022-1081`) | no |

## What is broken or missing for an agent

- **No tool posts a payable.** The prompt's probe criterion "mutates state or posts a payable" is satisfied by the state mutations, but an agent looking for an outstanding obligation after a force-majeure claim finds none - it is charged in cash later.
- **The roll's state mutation can contradict its data (R36-01).** `structuredPayoffCents` is computed from the old floor (`advanced-systems.ts:1457-1464`) while the stored floor is overwritten (`:1426-1431`).
- **The probe cannot be reproduced here (R36-07).** No runtime evidence exists in this batch; the table is source-derived.

## What a `--seed 1` probe would assert (not run)

1. `roll_forward_contract` on an open contract returns `OK`, cash falls by exactly `feeCents`, and `deliveryDay` moves later.
2. `cancel_forward_contract` returns `OK`, cash changes by exactly `netCents`, and the status is `cancelled`.
3. `claim_force_majeure` without recorded evidence returns `CLAIM_DENIED` with the contract still `open`; with a filed record plus sign-off it returns `OK` and the status is `relieved`.
4. A second roll/cancel/claim on the same contract is refused (status not open).

## Evidence

- Source symbols: `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure`.
- No dispatcher probe was run; the table is read from the handlers.

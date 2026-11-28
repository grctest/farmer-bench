# Stage 7 — Dispatcher probe

Design intent: call all three tools under `--seed 1` and confirm each mutates state or posts a payable.

**Status: no dispatcher probe executed; source inference only. (source-verified)**

No dispatcher run was executed here (it would write artifacts outside the assigned folders) and no live model provider was invoked; no runtime cash delta is claimed.

Source-verified expectations:

- `roll_forward_contract` (`advanced-systems.ts:1000`): with an open priced contract and cash, returns `OK`, a fee cash effect and a re-priced contract (`:1104-1109`).
- `cancel_forward_contract` (`:1147`): returns `OK` with `buybackCents`, `feeCents`, `netCents` and a cash post (`:1199-1240`).
- `claim_force_majeure` (`:1292`): without `state.forceMajeure.filed` or an inspector notice, returns `CLAIM_DENIED`/`EVIDENCE_MISSING` (`:1333-1344`); with recorded evidence, `OK` with `status:'ACT_OF_GOD'` and cash deferred to Night (`marketing-contracts.ts:945-1004`).

**Finding (medium, source-verified):** no committed seed-1 reference exercises all three tools. Fix: add a `contract_relief_actions` mechanic scenario signing a forward, calling the three tools with and without evidence, and asserting fee cash deltas, contract statuses and the Night reconciliation line.

Live chain: tools (`advanced-systems.ts:1000,1147,1292`) → helpers (`marketing-contracts.ts:1397,1463,1530`) → ledger (`:1069,1201`; Night `:956`).

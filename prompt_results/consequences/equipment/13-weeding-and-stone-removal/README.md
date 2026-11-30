# Consequence audit — weeding and stone removal (SOURCE-ONLY)

Scope: `stone_picker` (`stone_pick`), `mechanical_weeder` (`weed`) and `row_hoe`
(`weed`) — all T1 tractor-mounted, 75 hp required, not in `starting_fleet` — from
omitted/delayed/mistimed passes through field stone load, weed seedbank, implement
damage, crop injury, compaction, multi-season pressure, buyer consequences, repair,
ledger and NAV.

## Overall verdict: Partially functional

Technical result: **Partially functional** — stone, seedbank, timing, calibration,
wear/breakdown and cold-exposure seams are live, but implement spill/fire, residue
cleaning and resistance seams are absent.
Economic result: **Partially functional** — crop lots and implement resale settle from
the same stone/weed/condition truth, but feed-diversion/donation laundering guards and
cross-field spread pricing were not traced.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`,
perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 days
for multi-season seedbank claims; `realism_v1` where zone/grid weed spread matters). No
runtime probe was performed: no tests, lint, typecheck, `lat check`, full checks, live
providers, or dispatcher calls were run.

## Evidence classes

- **source-verified**: symbol located with at least one live caller traced.
- **committed-artifact**: catalog JSON entries, doc constants, or design-doc claims
  without a fully traced live caller chain.
- **historical**: prior `prompt_results/` text (not used as proof here).

## Gate verdicts

| Gate | Verdict | File |
|---|---|---|
| 1. Triggerable and reachable | Partially functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 2. Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 3. Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 4. Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 5. Persistent | Partially functional | [gate-05](gate-05-persistent.md) |
| 6. Observable and actionable | Partially functional | [gate-06](gate-06-observable-and-actionable.md) |
| 7. Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 8. Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 9. Settled and durable | Partially functional | [gate-09](gate-09-settled-and-durable.md) |
| 10. Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

Further detail: [causal-chain-matrix](causal-chain-matrix.md),
[findings-and-fixes](findings-and-fixes.md), [verification](verification.md).

## Caveats

- Opening `MachineState.machineId`/`equipmentId` equal catalog ids
  (`stone_picker`, `mechanical_weeder`, `row_hoe`); purchased units receive generated
  `machineId` values from persisted state.
- Catalog prices/provenance are `estimate`/`low` confidence (committed-artifact).
- No implement-spill, implement-fire, hopper/residue-cleaning, or resistance symbols
  were located; those rows are `MISSING` gaps, not runtime findings.

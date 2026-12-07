# Gate 6 — Observable and actionable

Verdict: **Pass (infrastructure set)**.

| Alert / readout | Code | Enabling tool | Evidence |
|---|---|---|---|
| Asset due/overdue | `get_infrastructure_status` | inspect/repair (`tools/registry/infrastructure.ts:378-383`) | source-verified |
| Structure status | `get_structure_status` | repair_structure (`:445`) | source-verified |
| Drainage blowout probability | `get_drainage_status` | repair_tile (`:954-957`) | source-verified |
| Winterisation deadline | `get_winterisation_status` | winterise_irrigation (`:590`) | source-verified |

Attachment/overload/fire/spill alerts were not exhaustively checked.

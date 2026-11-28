# Stage 10 — Failure modes and recovery (pump)

**Intent.** Guards reject specifically and non-destructively with an actionable path.

| Guard | Result | Recovery |
|---|---|---|
| Overdue uninspected | `INFRASTRUCTURE_INSPECTION_DUE` + Night risk | `inspect_infrastructure_asset` (notice gap F-04) |
| Failed asset | `INFRASTRUCTURE_FAILED`/`_PUMP`, derate water service | `repair_infrastructure_asset` |
| Blocked field | `PASTURE_ASSET_FAILED`/field-work gate/scheduler generic reason | repair (scheduler says advance_one_day — F-03) |
| Housing/storage capacity | N/A | N/A |
| Raised spoilage | N/A (does not apply to pump) | N/A |
| Storm/flood at cap | storm unwired (F-02); flood live; protection rejects ids (F-05) | `protect_flood_assets` gap |
| Lien-blocked sale | independent of pump | `release_lien` |

**Non-destructive (source-verified):** rejected repair returns original state (242-310); failed construct grants no condition (582-593); duplicate registration rejected before ledger; flood protection idempotent.

**Evidence matrix:** non-destructive [source-verified Pass]; disclosure [source-verified Partial F-03/F-04]; protection gap [source-verified F-05].

**Findings:** F-03, F-04, F-05. **Regression:** + each guard named + enabling tool; - rejected repair leaves cash/condition unchanged.

# Stage 10 — Failure modes and recovery (gate)

**Intent.** Guards reject specifically and non-destructively with an actionable path.

| Guard | Result | Recovery |
|---|---|---|
| Overdue uninspected | `INFRASTRUCTURE_INSPECTION_DUE` + Night risk | `inspect_infrastructure_asset` (notice-map gap F-04) |
| Failed asset | `INFRASTRUCTURE_FAILED` + `INFRASTRUCTURE_FAILED_GATE`, service derate | `repair_infrastructure_asset` (mapped for base code) |
| Blocked field | `PASTURE_ASSET_FAILED` / field-work gate / scheduler generic reason | repair (scheduler says advance_one_day — F-03) |
| Housing/storage capacity | N/A (no barn/bin link) | N/A |
| Raised spoilage | N/A | N/A |
| Storm/flood at cap | storm unwired (F-02); flood live, protection rejects ids (F-05) | `protect_flood_assets` gap |
| Lien-blocked sale | independent of gate | `release_lien` (mapped) |

**Non-destructive (source-verified):** rejected repair returns original state (infrastructure.ts 242-310); failed construct grants no condition (582-593); duplicate/unknown registration rejected before ledger; flood protection idempotent.

**Evidence matrix:** non-destructive rejections [source-verified Pass]; enabling-tool disclosure [source-verified Partial F-03/F-04]; protection gap [source-verified F-05].

**Findings:** F-03, F-04, F-05. No money-mint/state-corruption path source-verified. **Regression:** + each guard returns named code + enabling tool; - rejected repair leaves cash/condition unchanged.

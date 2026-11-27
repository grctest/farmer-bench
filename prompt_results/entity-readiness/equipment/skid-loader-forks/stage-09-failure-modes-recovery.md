# Stage 9 — Failure modes and recovery (`skid_loader_forks`)

**Stage verdict: Partially functional (source-verified).**

| Failure | Code/source | Non-destructive | Recovery | Evidence |
|---|---|---|---|---|
| Missing attachment | `UNKNOWN_EQUIPMENT` (`registry/machinery.ts:876-885`) / `IMPLEMENT_INCOMPATIBLE` unknown implement (`registry/machinery-configure.ts:130-140`) | Yes | `buy_machine`/`lease_machine` | source-verified |
| Mismatched job | `IMPLEMENT_INCOMPATIBLE` + enabling tool (`machine-capability.ts:351-385`) | Yes | `configure_machine` | engine source-verified; public path blocked by FRK-01 |
| Grounded site | `machineGrounded` pause (`machinery-system.ts:284-293`), work-window gate | Yes | `repair_machine`, `advance_one_day`, `resume_work_order` | source-verified |
| Empty tank | `fuelBurnAgainstReserve` dry (`machinery.ts:1221-1241`) | Yes | `refuel_machine` | source-verified |
| Breakdown | `outOfService`/`readyTick`/`partsStatus` (`machinery-system.ts:384-407`) | Yes | `repair_machine` | source-verified |
| Cold-start refusal | `coldStartFailureRisk` (`machinery.ts:1307-1313`) | Yes | `lay_up_machine`, winter diesel | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` (`registry/machinery.ts:1519-1533`) | Yes (covenant marker written deliberately) | `release_lien`/`pay_off_lien` | source-verified |
| Configure without operation | `IMPLEMENT_INCOMPATIBLE` + `start_work_order` (`registry/machinery-configure.ts:143-165`) | Yes | bind an order | source-verified (FRK-02) |

Invariants: unique ids (`invariants.ts:1084`), bounded money (`:1271-1279`), work-order binding (`:709-712`). No retry executed; recovery across a tick is source-derived, not runtime-probed.

**Findings:** FRK-01, FRK-02. **Regressions:** positive — each rejection returns unchanged state with an enabling tool; negative — forged price/id cannot mint cash or duplicate the asset.

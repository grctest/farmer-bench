# Stage 9 — Failure modes and recovery (`skid_loader_bucket`)

**Stage verdict: Partially functional (source-verified; SLB-01/SLB-02 constrain two paths).**

| Failure | Rejection (exact code/source) | Non-destructive? | Recovery / enabling tool | Evidence |
|---|---|---|---|---|
| Missing attachment | `UNKNOWN_EQUIPMENT` (`registry/machinery.ts:876-885`) or `IMPLEMENT_INCOMPATIBLE` "unknown implement" (`registry/machinery-configure.ts:130-140`) | Yes — returns original `state` | `buy_machine` / `lease_machine` | source-verified |
| Mismatched job | `IMPLEMENT_INCOMPATIBLE` with reason and `enablingTool: configure_machine` or `buy_machine` (`machine-capability.ts:351-385`) | Yes — order paused, not charged | `configure_machine` to the correct attachment | source-verified at engine; **unreachable from native `start_work_order` call (SLB-01)** |
| Grounded site (machine or trafficability) | `machineGrounded` pauses order (`machinery-system.ts:284-293`); work-window `TRAFFICABILITY` / `LIGHTNING_WINDOW` gate | Yes — no wear/hours on the pausing tick | `repair_machine`, `advance_one_day`, `resume_work_order` | source-verified |
| Empty tank | `fuelBurnAgainstReserve` sets `dry`; order paused after consuming only litres above the 5 L reserve (`machinery.ts:1221-1241`, `machinery-system.ts:356-363,409-415`) | Yes — wear/hours skipped on dry tick | `refuel_machine` / `manage_fuel` | source-verified |
| Breakdown | `rollBreakdown` sets `outOfService`, `readyTick`, `partsStatus` (`machinery-system.ts:384-407`) | Yes — state records the fault, no cash mint | `repair_machine` (express/yard/dealer) | source-verified |
| Cold-start refusal | `coldStartFailureRisk` 0.25 in freezing on summer diesel; risk added to breakdown probability (`machinery-system.ts:316-320,369-380`) | Yes — probabilistic, no silent success | `lay_up_machine` before freeze / `buy_fuel` winter diesel | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: release_lien` (`registry/machinery.ts:1519-1533`) | Yes — also writes `withCovenantMarker` (a deliberate state record, not a rollback) | `release_lien` / `pay_off_lien` | source-verified |
| Configure without operation | `IMPLEMENT_INCOMPATIBLE` with `enablingTool: start_work_order` (`registry/machinery-configure.ts:143-165`) | Yes | create/bind a work order first | source-verified (SLB-02) |

**Invariants:** every handler returns the original state on rejection; `assertStateInvariants` checks unique machine ids (`invariants.ts:1084`), money bounds (`:1271-1279`) and work-order bindings (`:709-712`). No runtime replay was executed, so retry/invariant survival across a tick is **source-derived, not runtime-probed**.

**Findings:** SLB-01, SLB-02. **Regressions:** positive — each rejection above returns the unchanged state and an `enablingTool`; negative — a forged `priceCents`, duplicate `machineId` or fractional quantity is ignored/refused without minting cash.

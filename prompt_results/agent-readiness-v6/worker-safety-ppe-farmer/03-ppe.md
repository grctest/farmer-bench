# Stage 3 - PPE

Persona stocks PPE so a crew can work dangerous jobs safely. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Value | Class |
| --- | --- | --- |
| Tool | `buy_ppe` (`src/farmbench/tools/registry/compliance.ts:952-981`), domain `compliance`, phase `M/A/E` | source-verified |
| Engine | `src/farmbench/engine/labour-compliance.ts#buyPPE` (`486-560`) | source-verified |
| Catalog | `PPE_PROFILES` (`132-164`): respirator 4,500c/0.5; gloves 1,200c/0.8; goggles 900c/0.85; hearing 1,500c/0.9; applicator_respirator 6,500c/0.35; cut_gloves 2,800c/0.6; fall_harness 12,000c/1.0 | source-verified |
| Hazard factor | `ppeHazardFactor` (`184-204`) | source-verified |
| Consumers | `rollInjury` (`labor-system.ts:270,295`), `safetyIncidentRate` (`safety-system.ts:7-18`), `machinery-system.ts:441-442` (breakdown probability) | source-verified |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | closed ppe id table; unknown id -> `VALIDATION_ERROR` | pass | `buyPPE` (`502-509`) | source-verified |
| Exposed | integer quantity expressible by the provider | **fail** - `quantity` is dropped from the provider schema (WS-11, Low) | `mutationToolArgKeys` | source-verified |
| Reachable | cash check; line cap 12 distinct ids; merges allowed at cap | pass | `buyPPE` (`510-521`) | source-verified |
| Executed | stock merged/added and ledger posted | pass | `522-558` | source-verified |
| Effective | strongest stocked line scales by coverage over employed heads | pass | `ppeHazardFactor` (`184-204`) | source-verified |
| Effective | factor reaches the Night injury roll | pass | `labor-system.ts:270,295` | source-verified |
| Effective | spray PPE gate | **partial** - requires only one allocated `applicator_respirator`, not crew coverage (WS-09) | `sprayPPEStocked` (`213-220`) | source-verified |
| Settled | ledger balanced; `equipment` (capital) debit rather than expense | partial (WS-14, Low) | `530-538` | source-verified |
| Durable | stock is permanent - never consumed, expired or worn | **fail** (WS-02, prior Low) | no writer decrements `ppe` | source-verified |
| Observable | `get_safety_status` and `get_labour_compliance_status` publish lines, allocated units and factor | pass | `observe.ts:1452-1474`, `compliance.ts:997-1002` | source-verified |

## Trace

1. **Handler.** `buy_ppe` reads `ppeId`/`ppe_id` and `quantity` (default 1) and calls `buyPPE(state, ppeId, quantity, state.clock)` (`compliance.ts:961-978`).
2. **Engine.** Validates the profile and integer quantity, enforces `MAX_PPE_LINES` only for a new line, computes `costCents = profile.costCents * quantity`, refuses insufficient cash, merges the line, and posts `equipment` debit / `cash` credit (`labour-compliance.ts:502-558`).
3. **Useful units.** `usablePPEQuantity` caps a line at the employed headcount (at least 1), so surplus units are stored but inert (`172-175`).
4. **Hazard factor.** Only the line with the lowest `hazardFactor` contributes; coverage is `allocated / heads`, factor `1 - coverage * (1 - best)` (`184-204`). One respirator for four hands gives `1 - 0.25*0.5 = 0.875`.
5. **Consumers.** `rollInjury` multiplies the injury rate by `min(1, max(0.2, factor))` and the ergonomic rate by the same band; the machinery Night pass multiplies breakdown hazard by the same factor (`machinery-system.ts:441-442`).
6. **Ledger/NAV.** The `equipment` debit is a capital-account entry for consumable stock; scoring does not include the PPE stock as an asset, so the purchase lowers NAV by its full cost.

## Notes

- Multiple different PPE lines do not stack: one strongest line is chosen. This is documented and coherent ("one respirator must not protect a whole crew"), but it means a fall harness (factor 1.0) adds nothing to hazard reduction beyond the harness gate in bin entry.
- The spray gate (`sprayPPEStocked`) needs one allocated respirator; the hazard factor then still discounts by coverage. A crew of six with one respirator clears spray while only one sixth is covered.
- PPE never depletes (WS-02), so the PPE strategy has a one-time cost.

# Findings and fixes

Re-derived on 2026-12-29 from fixed-seed probes (seed `1`) and static inspection of the current tree. Ranked by severity.

No invented bearing age, no fabricated refuge helper, no fabricated fixed-cost/yield constant, no silent success, and no accidental cash or NAV credit was found. The findings below are contract/parity gaps at the decision boundary.

## F1 — Medium: engine literal fallback remains for the catalog-governed fish price

- **Evidence:** `lat.md/marketing-channels.md#Fish price catalog authority` states the fish price has one catalog-backed authority "with the engine fallback used only when no valid provisional row resolves". The code still carries that engine literal:
  - `src/farmbench/engine/animal-enterprises.ts:91` — `export const FISH_CENTS_PER_LB = catalogFishCentsPerLb() ?? 500;`
  - `src/farmbench/engine/animal-enterprises.ts:107-128` — `fishProvisionalPrice()` returns `FISH_CENTS_PER_LB` tagged `source: 'provisional'` when the `fish-cents-per-lb` row is absent or invalid.
  - The catalog row currently exists (`src/farmbench/catalog/provisional.ts:892`, value `500`), so the shipped seed-1 path is catalog-authoritative (`source: 'catalog'`, observed). Removing or corrupting that row would silently fall back to the engine literal instead of failing closed.
- **Why it matters:** the prompt's check 2 states "no engine fallback may be reintroduced for a catalog-governed price". The docs disclose the current fallback, so this is a known product decision rather than a hidden default, but the literal remains the one path that can supply a price without the catalog authority.
- **Fix (fail closed):**
  - In `src/farmbench/engine/animal-enterprises.ts`, replace `catalogFishCentsPerLb() ?? 500` with a catalog-only read that throws (or returns an explicit unavailable result) when the `fish-cents-per-lb` row is absent/invalid; remove the numeric literal from the engine path.
  - In `fishProvisionalPrice()`, return a documented `CATALOG_UNAVAILABLE` (already registered in `src/farmbench/tools/tool-codes.ts`) instead of `FISH_CENTS_PER_LB` when the row cannot resolve.
  - Keep the 500 value only in the provisional register/calibration band (`catalog/provisional.ts:892`, `validity/calibration.ts:1223`) and the calibration report.
  - Add a regression test asserting that removing the `fish-cents-per-lb` row makes `fishProvisionalPrice()` fail closed (no numeric fallback).
  - Update the doc paragraph to drop the "engine fallback" sentence once removed.

## F2 — Low: the requested fixed-cost/yield calibration has no tool and no documented absence

- **Evidence:** An agent requesting a fixed-cost calibration through the dispatcher gets `NOT_FOUND` (`rawCode: UNKNOWN_TOOL`) for `get_fixed_cost_calibration`; a grep of `src/farmbench/tools/**` finds no fixed-cost or yield calibration surface. The only yield/price constants are the code-level `PERENNIAL_PROFILES` bands (`src/farmbench/engine/perennial-blocks.ts:112-204`). No `lat.md` section names this seam as an open product decision.
- **Why it matters:** prompt check 4 accepts "a specific code or a documented absence". The code does reject cleanly, but an auditor cannot tell whether the seam is intentionally open or simply missing.
- **Fix:** add one explicit sentence to `lat.md/crops.md#Orchard and perennial husbandry` (or `lat.md/catalog-domains.md`) stating that fixed-cost and yield calibration is not an implemented seam; the published profile bands are code-level provisional constants and must not be treated as calibrated external data. Optionally add a `PERENNIAL PROFILES ARE PROVISIONAL` note in `lat.md/design-decisions.md#Evidence over claims`.

## F3 — Low: `get_perennial_status` reads `paybackBeyondHorizon: false` for a block whose crop profile is missing

- **Evidence:** In `src/farmbench/tools/registry/perennial-blocks.ts:639` (`get_perennial_status`), a persisted block whose `cropId` has no `PERENNIAL_PROFILES` entry yields `yearsToBearing: null` and `realizableValueCents: null`, but the `beyondHorizon` expression is:
  - `(yearsToBearing !== null && yearsToBearing > 0) || (realizableValueMinusEstablishmentCostCents !== null && realizableValueMinusEstablishmentCostCents <= 0)` — both branches are false for `null`, so `paybackBeyondHorizon` is reported `false` and no warning is emitted.
  - Runtime: a block with `cropId: 'olive'` returned `yearsToBearing: null`, `paybackBeyondHorizon: false`, `alerts: 0`, `horizonWarning: null`. `perennialBlockView` (engine, line 1523) correctly returns `undefined`.
- **Why it matters:** for the one state that can reach a missing profile (corrupt/hand-edited state), the status read treats an unknown profile as if it were in-horizon instead of marking an absence.
- **Fix:** in the `get_perennial_status` block in `src/farmbench/tools/registry/perennial-blocks.ts`, compute `const profileMissing = profile === undefined;` and set `beyondHorizon = profileMissing || ...`, and add `profileMissing: true` (or `profileKnown: false`) to the returned block with a warning. Add a unit test over a block whose `cropId` is not a key in `PERENNIAL_PROFILES`.

## F4 — Low: refuge gate uses the largest persisted acreage instead of the current order's attestation

- **Evidence:** `src/farmbench/engine/input-market.ts:1207-1250` (`persistedRefugeAcres`) takes the **maximum** `refugeAcres`/`refugeTotalAcres` across all inventory lots, scheduled orders and fields for the product. `refugeOrderGate` (line 1252) prefers the persisted values whenever any identity exists.
- **Runtime (seed 1, signed `ip_corn` contract with a `'refuge'` document):**
  - `order_input` with `refugeAcres: 20, refugeTotalAcres: 100` was accepted and persisted.
  - A later `order_input` with `refugeAcres: 5, refugeTotalAcres: 100` was also accepted (the order recorded `refugeCompliant: false`, but the gate passed on the stale max `20`). It returned `PARTIAL_FILL` instead of `REFUGE_SHORTFALL`.
- **Why it matters:** the gate does not bind the attestation to the order/contract being placed; once any compliant identity is recorded, later non-compliant attestations are admitted. This does not fabricate a number or a credit, but it weakens the fail-closed property.
- **Fix:** in `src/farmbench/engine/input-market.ts`:
  - When `attested` contains both `refugeAcres` and `refugeTotalAcres`, evaluate `refugeComplianceMet` on those values directly instead of substituting the persisted max.
  - Scope `persistedRefugeAcres` to the active contract/programme (carry `contractId`/`programmeId` on the persisted `specialtyIdentity` and filter on it) so one contract's refuge evidence cannot satisfy another.
  - Add a regression test: after a compliant attestation, a later order attesting below 20% returns `REFUGE_SHORTFALL`.

## F5 — Informational: seed-1 opening cash cannot afford any published perennial profile

- **Evidence:** Seed 1 opens with one 40-acre field (`F-001`) and `10,000,000` cents. The cheapest profile is strawberry at `600,000` c/acre (`src/farmbench/engine/perennial-blocks.ts:191-194`), i.e. `24,000,000` cents for the field. The probe's `establish_perennial_block` for both `strawberry` and `apple` returned `INSUFFICIENT_CASH` (`rawCode: INSUFFICIENT_FUNDS`).
- **Why it matters:** the perennials path cannot be exercised from a clean seed-1 opening without first accumulating cash; this is likely an intended economic gate, not a defect.
- **Fix:** no code change required. If the benchmark intends perennials to be reachable early, consider a smaller test field or scenario capital in a dedicated fixture, but do not lower the published per-acre establishment cost in the shared profile.

## Score-effect summary

| Boundary path | Cash effect | NAV effect |
|---|---|---|
| Perennial establishment refusals (unknown crop, caller override, insufficient cash) | 0 | 0 |
| Perennial harvest before bearing / no block | 0 | 0 |
| Fish price read | 0 | 0 |
| Fish sale at catalog price (10 lb) | `+5,000` c | `+5,000` c |
| Fish sale with caller price override (`VALIDATION_ERROR`) | 0 | 0 |
| Refuge refusal | 0 | 0 |
| Adequate refuge order | prepaid deposit; cash↔inventory | 0 |
| Fixed-cost / unknown tool request (`NOT_FOUND`) | 0 | 0 |

No seam produced a silent success, an invented constant, or a hidden credit. The single contract gap is the remaining fish-price literal fallback (F1).

## Implementation status

Re-verified on 2026-12-31 against the current tree. Every finding is resolved except F5, which was informational only.

| Finding | Severity | Status | Files / symbols changed | Verification |
|---|---|---|---|---|
| F1 | Medium | **Implemented and verified** | `src/farmbench/core/errors.ts` (`CatalogUnavailableError`); `src/farmbench/tools/tool-codes.ts` (`classifyToolError` maps to `CATALOG_UNAVAILABLE`); `src/farmbench/engine/animal-enterprises.ts` (`requireCatalogFishCentsPerLb`, `FISH_CENTS_PER_LB`, `fishProvisionalPrice`); `lat.md/marketing-channels.md#Fish price catalog authority` | `tests/unit/animal-fixes-critical.test.ts` — "a missing fish-cents-per-lb row fails closed without an engine fallback" (pass); targeted probe removing the `fish-cents-per-lb` row and calling `get_fish_pond_status` returns `CATALOG_UNAVAILABLE` |
| F2 | Low | **Implemented and verified** | `lat.md/crops.md#Orchard and perennial husbandry` (explicit documented absence of fixed-cost/yield calibration) | `lat check` resolves the edited section and links (only pre-existing unrelated findings remain) |
| F3 | Low | **Implemented and verified** | `src/farmbench/tools/registry/perennial-blocks.ts` (`get_perennial_status`: `profileKnown`, `beyondHorizon` true for missing profile, explicit warning) | `tests/unit/engine/perennial-blocks.test.ts` — "a block with an unknown crop profile reports the missing profile instead of in-horizon" (pass) |
| F4 | Low | **Implemented and verified** | `src/farmbench/engine/input-market.ts` (`refugeOrderGate` evaluates a complete order attestation directly; `persistedRefugeAcres` scoped by `programmeId`; ordered seed identity stamps `programmeId`); `src/farmbench/tools/registry-work-order-planting.ts` (`plantSeedLotSnapshotFor` carries `programmeId`) | `tests/unit/w4-inputs.test.ts` — "a later short attestation is refused even after compliant refuge is persisted", "refuge evidence from another programme cannot satisfy this one", "order_input evaluates the current attestation end-to-end" (all pass); `tests/strict-policy-gates.test.ts` updated to the current-attestation contract (pass); single-seed probe: `order_input` 20/100 → `PARTIAL_FILL`, then 5/100 → `REFUGE_SHORTFALL` |
| F5 | Informational | **No code change (intentional economic gate)** | none | seed-1 opening cash still cannot afford any published profile; documented behaviour, not a defect |

### Intentional behaviour changes

- `fishProvisionalPrice()` no longer returns a `source: 'provisional'` numeric fallback. A missing/invalid `fish-cents-per-lb` row now fails closed with `CATALOG_UNAVAILABLE`; `FISH_CENTS_PER_LB` is catalog-only with no literal fallback.
- `refugeOrderGate()` evaluates a complete `refugeAcres`/`refugeTotalAcres` attestation supplied with the current order directly (instead of ignoring it and substituting a persisted maximum), and persisted refuge evidence is scoped to the active programme. Stale tests that encoded the old "attestation ignored" contract were updated rather than deleted.
- `get_perennial_status` now marks a block whose `cropId` has no profile as `profileKnown: false`, `paybackBeyondHorizon: true` with an explicit unknown-profile warning instead of reporting it as in-horizon.

### Known comparability notes

- No golden/reference artifacts were regenerated. The fish price value is unchanged (500 c/lb from the catalog), so no reference year should diverge; the only contract change is the missing-catalog error path, which the shipped catalog never exercises.

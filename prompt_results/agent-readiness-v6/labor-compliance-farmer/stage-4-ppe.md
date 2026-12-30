# Stage 4 — PPE

**Goal:** `buy_ppe` with `ppeId`/`ppe_id` and integer `quantity` for `respirator`, `gloves`, `goggles`, `hearing`; stock caps, cash posting, hazard-factor composition and a measurable worker injury-roll change.

**Stage status: Fully functional** (source-verified). No defects specific to PPE; quantity affects the hazard factor through coverage, not only presence.

## Public surface

| Item | Value |
|---|---|
| Tool / action | `buy_ppe` / `buy_ppe`, order 97 |
| Domain / phase | compliance / `M/A/E` |
| Schema | `{action, ppe_id, quantity, ...generated union}`; `ppeId` alias normalizes and validates (`validateToolArgs` `ok:true`); `quantity` is JSON `number`; the handler rejects non-integers |
| Handler | `complianceToolEntries` invoke (`tools/registry/compliance.ts:972`) |
| Engine | `buyPPE(state, ppeId, quantity, clock)` (`labour-compliance.ts:487`) |
| Result codes | `OK`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, `RECORD_CAP_EXCEEDED` |
| Availability | no `available`/`prerequisite`; phase `M/A/E` |

## Catalogue (PPE_PROFILES, `labour-compliance.ts:133`)

| ppeId | cost | hazardFactor | role |
|---|---|---|---|
| `respirator` | 4,500c | 0.5 | general hazard |
| `gloves` | 1,200c | 0.8 | general hazard |
| `goggles` | 900c | 0.85 | general hazard |
| `hearing` | 1,500c | 0.9 | general hazard |
| `applicator_respirator` | 6,500c | 0.35 | spray booking gate (`sprayPPEStocked`) |
| `cut_gloves` | 2,800c | 0.6 | flower-cut gate (`flowerCutPPEStocked`) |
| `fall_harness` | 12,000c | 1 | confined-space harness gate (bin entry) |

## End-to-end trace

| Gate | Trace | Exact symbol | Class |
|---|---|---|---|
| Exposed | single entry; provider schema admits `ppe_id`+`quantity`; `ppeId` alias dispatches | `compliance.ts:972`, `exportToolSchemas`, `validateToolArgs` | source-verified |
| Reachable | no gate; requires cash ≥ `cost * quantity` | `buyPPE` 518-520 | source-verified |
| Executed | safe-integer `quantity >= 1`; unknown id → `VALIDATION_ERROR`; merges into an existing line; distinct-line cap `MAX_PPE_LINES = 12` (a merge is allowed when full) | `buyPPE` 496-520, 505-516 | source-verified |
| Cash posting | balanced `equipment` debit / `cash` credit; `finance.cashCents = accountBalanceCents(ledger,'cash')`; `usefulQuantity = min(qty, max(1, employed))` returned | `buyPPE` 529-560 | source-verified |
| Persisted state | `extendedSystems.labourCompliance.ppe[]`; invariant: id in `PPE_PROFILES`, `quantity` safe integer ≥ 0, line cap 12 | `invariants-extra.ts:481-489` | source-verified |
| Hazard composition | `usablePPEQuantity = min(qty, max(1, employed))`; `ppeHazardFactor` picks the lowest hazardFactor line, scales by `min(1, allocated/heads)`, returns `1 - coverage*(1-best)`; strongest single line only (lines never multiply) | `labour-compliance.ts:173,185-207` | source-verified |
| Worker injury roll | `rollInjury` (`labor-system.ts:246`) reads `ppeStatus(state).factor` (263) and feeds both `ergonomicInjuryRate` (265) and `safetyIncidentRate` (288); `safetyIncidentRate = base * certDiscount * (1+fatigue/100) * clamp(ppe,0.2,1)` → a 0.5 factor halves the incident rate | `safety-system.ts:7`, `labor-system.ts:246-300` | source-verified |
| Second injury readout | `injuryRiskFor` uses the identical formula (advisory only) | `labor-system.ts:318-338` | source-verified |
| Machinery hazard | breakdown/header hazard multiplied by `ppeHazardFactor(next)` | `machinery-system.ts:433-434` | source-verified |
| Spray / bin / flower gates | spray binding needs `applicator_respirator` stock (`sprayPPEStocked`), `fall_harness` satisfies the bin-entry harness gate, `cut_gloves` for flower cuts | `registry-work-order-activation.ts:571-600`, `bin-entry.ts:81`, `labour-compliance.ts:214-230` | source-verified |
| Machine-order PPE gate | a hired operator cannot bind a machine order while `ppeHazardFactor >= 1`; rejection code `PPE_REQUIRED` naming `buy_ppe`, caller `ppe` arg echoed as ignored | `registry-work-order-activation.ts:565-585` | source-verified |
| Observation | `get_labour_compliance_status.ppeAllocation`, `ppeHazardFactor`; `get_safety_status.ppe` / `ppeStock`; `get_observation.readiness.crew[].ppeFactor/ppeStocked/ppeEligible` | `compliance.ts:1017-1019`, `observe.ts:1548`, `observe-views.ts:7048,7168-7170` | source-verified |
| Ledger / NAV | cash falls by the cost; the `equipment` asset account is not valued by `navAssetTotalCents` (machinery NAV comes from `state.machinery.machines`), so PPE is a net NAV cost | `scoring.ts:1495-1518`, `buyPPE` 529-545 | source-verified |

## Notes

- **Quantity has effect beyond presence**: coverage = `allocated / employed heads`; one respirator on five hands returns 0.9, five respirators return 0.5. With zero employed hands `heads = 1`, so one respirator gives full coverage (0.5) and still halves machinery breakdown hazard. This is consistent with `lat.md` ("one respirator must not protect a whole crew").
- **No runtime distribution check**: a fixed-seed probe was not run; source arithmetic shows the rate changes (0.0002 → 0.0001 base incident rate; ergonomic rate also scaled), not the realised draw.
- **Stock cap** is per line (`MAX_PPE_LINES`), not per unit; units are unbounded except by cash.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| Exposed with `ppe_id`/`ppeId` + integer `quantity` | pass | source-verified |
| Required ids `respirator`/`gloves`/`goggles`/`hearing` handled | pass | source-verified |
| Stock caps + merge-when-full | pass | source-verified |
| Cash posting balanced and reconciled | pass | source-verified |
| Hazard-factor composition (coverage-scaled, strongest line) | pass | source-verified |
| Injury callers consume persisted hazard factor | pass (`rollInjury`, `injuryRiskFor`, machinery breakdown) | source-verified |
| Gates on spray/bin/flower/machine-order | pass | source-verified |
| Observation exposes PPE and factor | pass | source-verified |
| Measurable change in injury roll | source-verified formula; not runtime-probed | — |

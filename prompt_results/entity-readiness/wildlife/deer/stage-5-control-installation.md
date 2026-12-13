# Stage 5 - Control installation

Verdict: **Partially functional** (source-verified; DR-02 Medium). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Catalogue | Deer controls published | `deer_fence` (5,200c/ac, 0.78, 365d, no habituation), `repellent` (900c/ac, 0.38, 30d, 0.009/day) | `src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS` (96-136) |
| Tool | Provider-visible entry | `install_wildlife_control`, phase `M/A/E`, schema admits `advisoryOnly` | `src/farmbench/tools/registry/wildlife.ts` (115-160) |
| Cost | Published per-acre charge | `max(1, round(acres x costCentsPerAcre))`; cash gate | `wildlife.ts#installWildlifeControl` (720-726) |
| Ledger | Balanced pair | `crop_protection` debit / `cash` credit | `wildlife.ts` (747-765) |
| Cap | Four active controls | `RECORD_CAP_EXCEEDED` | `wildlife.ts` (709-712); `MAX_WILDLIFE_CONTROLS_PER_FIELD` (139) |
| Duplicate | Refused | `DUPLICATE_CONTROL` | `wildlife.ts` (704-708) |
| Habituation | Efficacy decays with elapsed days | `efficacy - elapsed x habituationPerDay`, 0 after persistence | `wildlife.ts#controlEfficacy` (274-296) |
| Suppression | Feeds the same damage math | `wildlifeDamageRemainingForSpecies` used by `wildlifeFieldFactor` | `wildlife.ts` (412-432, 523-525) |
| Payback gate | Enforced by default | `requireEconomicPayback: input['advisoryOnly'] !== true`; `BELOW_ECONOMIC_THRESHOLD` | `registry/wildlife.ts` (137-141); `wildlife.ts` (727-729) |
| Seam | Installing creates the damage seam | `wildlife: { controls: [...], observations: ... }` is written even when `field.wildlife` was undefined | `wildlife.ts` (766-773) |

## Trace

`install_wildlife_control` -> `installWildlifeControl` -> ledger + control record -> `controlEfficacy` -> `wildlifeDamageRemainingForSpecies` -> `wildlifeFieldFactor`. The control genuinely suppresses deer in the same damage math. Two caveats: installing on an unscouted field creates the seam (activating hidden-pressure damage), and the payback decision falls back to hidden `wildlifePressure` when no fresh observation exists, so the agent is gated on numbers it cannot see.

## Findings

### DR-02 - Installing a control silently activates the damage seam (Medium)

- Severity: Medium (hidden state / material agent friction). Evidence class: source-verified.
- Where: `src/farmbench/engine/wildlife.ts#installWildlifeControl` (700-733, 766-773); `src/farmbench/tools/registry/wildlife.ts` (115-160).
- Why: `wildlifeFieldFactor` returns 1 only while `field.wildlife` is undefined. Installing a control creates the seam, so a previously undamaged field starts taking hidden-pressure damage. The tool description discloses the payback gate but not the activation, and the gate itself is evaluated against hidden seeded pressure when no fresh observation exists. Only `scout_wildlife`'s description discloses activation.
- Fix: disclose activation in the install tool description and result (`damageModelActivated: field.wildlife === undefined`), or require a fresh observation before installing (refuse with `SCOUT_REQUIRED` otherwise), or do not activate damage from an install alone.
- Positive regression: install on an unscouted field -> the result states whether the damage model was activated; with `SCOUT_REQUIRED` the call is refused before cash moves.
- Negative regression: install on an already-scouted field -> no activation flag change and the same suppression math.

## Regression scenarios

- Positive: fence installed at full deer pressure -> remaining factor `0.22`, damage falls by 78%.
- Negative: duplicate active fence -> `DUPLICATE_CONTROL`, no charge; a fifth control -> `RECORD_CAP_EXCEEDED`.

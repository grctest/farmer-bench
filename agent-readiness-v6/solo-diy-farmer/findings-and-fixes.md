# Findings and fixes — solo DIY farmer (v6)

Source-only audit; every finding re-derived from current `src/`. No runtime result is claimed. Regression scenarios are proposed, not executed. A concurrent A1–A16 remediation stream was active; mapped actions are pending unless visible in the current tree.

## Severity-ranked table

| ID | Sev | Stage | Grounded finding (source-verified) | Exact current source | Proposed fix | Positive regression (proposed) | Negative regression (proposed) | A-map |
|---|---|---|---|---|---|---|---|---|
| SOL-01 | High | 7 | No solo-pure profitable reference exists; the committed whole-farm baseline reports a seed-1 loss and is not a no-hire control, so persona profitability is unestablished. | `README.md`; `docs/reference/scripted-year-baseline.json`; `src/farmbench/runner/scripted.ts#runScriptedFarmYears` (committed-artifact) | Add a sanctioned owner-only driver/reference with person-hour costs explicitly reported and published flags tied to recomputed profit. | Owner-only driver reaches terminal state with a disclosed farm-only margin. | Inflated NAV from free feed value fails the reference check. | — |
| SOL-02 | Medium | 3/4 | Direct chores (`performSpeciesChore`, `husbandry_task`) pay cash but never debit owner hours or exposure, so a single crew's capacity use is understated and queued hazardous work accrues no exposure. | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (156–219); `src/farmbench/tools/registry/animal-care.ts:244-281`; `src/farmbench/engine/owner-exposure.ts#consumeOwnerExposure` | Charge owner hours/exposure on every direct chore, or classify them as scheduler-bound work orders so `capacityResourcesForState` sees the load. | Direct chore: owner hours drop by the chore duration. | Ten direct chores: capacity reflects all ten hours. | A10 |
| SOL-03 | Medium | 6/7 | Generic feed care credits `feedReserveValueCents` at 30¢/kg without an inventory/cash debit, inflating solo NAV and hiding input cost. | `src/farmbench/engine/care.ts#creditCareReserves` (374–417); `src/farmbench/tools/registry/animal-care.ts:270-281` | Require an inventory lot and post a balanced feed expense (same fix as CHK-02). | Feed care with a lot: lot value falls, NAV unchanged net of fee. | Feed care with no lot: rejected, no reserve value. | A4 |

## Concurrent plan caveat

A-map IDs are optional; re-check live source before closing any finding.

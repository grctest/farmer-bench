# Stage 3 — Cropping stop (conservation-lease farmer)

## Stage verdict

**Partially functional.** Only conservation easements set `enterpriseUse` and all planting/development paths skip such fields, but a partial-acre enrollment removes the whole field rather than only enrolled acres.

## Scope

Verify only conservation easements set `field.enterpriseUse` and stop agronomy/planting; test partial-acre enrollment and prove whether the whole field or only enrolled acres leave production; hunting leases must not impose the restriction.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | Enrollment tool M/A/E; no separate cropping-stop tool | source-verified |
| Provider schema / aliases | `kind` decides `restrictsCropping` from `LAND_ENTERPRISES` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `enrollLandEnterprise:189-195` maps the whole field to `enterpriseUse:'conservation_easement'` when `profile.restrictsCropping` | source-verified |
| Engine mutation | `src/farmbench/engine/agronomy.ts:632,1268` skips fields with `enterpriseUse !== undefined`; `src/farmbench/engine/animal-enterprises.ts:384` skips them too | source-verified |
| Scheduler / Night caller | Planting work-order choke refuses an enrolled field; agronomy tick pass skips it | source-verified |
| Persisted state / invariants | `field.enterpriseUse` cleared by `sweepExpiredLandEnterprises:246-253` and `terminateLandEnterprise:298-307` | source-verified |
| Observation | `get_field_status` reads field state; no enrolled-acre breakdown published | source-verified |
| Ledger / NAV / scoring | Payment still posts in full for declared acres; `computeDetailedNav` cash bucket only | source-verified |

## Positive path

A full-field conservation easement sets `enterpriseUse`, agronomy and animal enterprises skip the field, and planting work orders are refused; a hunting lease leaves the field croppable. Expiry or termination deletes the flag and the field returns to production.

## Negative / guard path

Enrolling 5 of 100 acres still sets `enterpriseUse` on the entire field, so all 100 acres leave production while payment is for 5. `enrollLandEnterprise:142-150` also refuses any field that already has an `enterpriseUse`, so an easement and hunting lease cannot coexist on one field.

## Citations

`src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`, `src/farmbench/engine/land-enterprises.ts#sweepExpiredLandEnterprises`, `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/animal-enterprises.ts`, `src/farmbench/engine/state/field-state.ts#FieldState`, `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- CL-78-2 — Medium — partial-acre enrollment takes the whole field out of production; either track enrolled acres on `FieldState` and prorate the development skip, or document whole-field semantics in the tool description and status payload.

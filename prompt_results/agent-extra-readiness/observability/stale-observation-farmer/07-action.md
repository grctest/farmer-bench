# 07 — Action

## Scope

Can the agent refresh a stale reading or apply a fresh reading through a real
tool, and does the action settle real state?

## What the docs promise

- `lat.md/crops.md#Precision imagery and decision support`:
  `applyImageryPrescription` refuses a stale order (`PRECONDITION_FAILED`) and
  a field with no management zones (`NO_MANAGEMENT_ZONES`), charges
  `PRESCRIPTION_COST_CENTS` (45,000), and writes per-zone factors through
  `setVariableIrrigation` (at most `MAX_VRI_ZONES` = 6).
- `lat.md/marketing-channels.md#Ecosystem markets`: fresh imagery is extra
  evidence for remote-sensing ecosystem programmes.

## What the code does (source-verified)

- **Refresh.** `tools/registry/imagery.ts#order_imagery` → `orderImagery`
  (`engine/imagery.ts:142`) debits the product cost through the ledger (cash
  account), appends a new `ImageryOrder` with a fresh validity window, and
  rejects with `RECORD_CAP_EXCEEDED` at `MAX_IMAGERY_ORDERS = 12` (line 52).
- **Apply.** `tools/registry/imagery.ts#apply_imagery_prescription` →
  `applyImageryPrescription` (`engine/imagery.ts:264`):
  - checks `imageryFresh` (inclusive) — stale returns `PRECONDITION_FAILED`;
  - reads `field.managementZones` or falls back to `field.zones`;
  - computes `imageryAdvice(order)` (line 253):
    `nitrogenFactor = 1.1 - nitrogen*0.4`,
    `irrigationFactor = 1.2 - moisture*0.5`, rounded to 3 dp;
  - writes `variableIrrigation` via `setVariableIrrigation`
    (`engine/variable-irrigation.ts:136`);
  - debits 45,000 cents to `labor` with a cash credit and returns the new
    state (`engine/imagery.ts:317–345`).
- **Settlement.** `variableIrrigationZoneFactors`
  (`variable-irrigation.ts:56`) validates factors 0.5..1.5 on known zones;
  `settleVariableIrrigation` (line 101) scales each zone's effective mm, and
  the irrigation pass calls it at `engine/water-rights.ts:1890`.
- **Second consumer.** `engine/ecosystem-markets.ts#ecosystemImageryEvidence`
  (line 498) requires a same-year, `imageryFresh` order for a `remote_sensing`
  programme; without one, verification applies a 5% measurement-uncertainty
  floor (`ecosystem-markets.ts:720`).

## Probe evidence (`--seed 1`)

`probes/probe-04-action.seed1.ts` (output
`probes/probe-04-action.seed1.out`), fresh run:

- `order_imagery({fieldId: 'F-001', productId: 'drone_thermal'})` → `OK`,
  180,000 cents; `advice = {nitrogenFactor: 0.884, irrigationFactor: 0.7,
  confidence: 0.9}`.
- `apply_imagery_prescription({orderId})` → `OK`, 45,000 cents; cash
  9,820,000 → 9,775,000.
- Resulting state: `field.variableIrrigation = [{Z-01, 0.7}, {Z-02, 0.7}]`;
  `settleVariableIrrigation(field, 10)` → both zones `appliedMm: 10,
  effectiveMm: 7`.
- Ledger gained the prescription posting (3 postings total).

`probes/probe-03-stale-alert-timing.seed1.out` day 16: same call on the
expired order → `PRECONDITION_FAILED` (data `{orderId}` only — see **F1**).

`probes/probe-04-action.seed1.out`, unzoned branch: stripping both zone seams
produces `VALIDATION_ERROR` (`field F-001 zones must list 1..6 zones`) from the
dispatcher invariant before the tool runs, so `NO_MANAGEMENT_ZONES` is
unreachable in the shipped single mode (**F3**).

## Notes

- Re-applying the same fresh order is allowed and charges 45,000 cents each
  time (it overwrites the same factors). This is a fee per application, not an
  idempotency failure, but an accidental double call is not deduplicated.
- `INSUFFICIENT_FUNDS` from either imagery tool carries no enabling tool
  (**F5**).

## Verdict

**Pass.** Both refresh (new order) and apply (per-zone VRI write + ledger
settlement) are real, state-mutating actions through the public tool surface;
a stale reading is refused. The rejection envelope drops the enabling tool
(**F1**), and the unzoned branch is unreachable (**F3**).



## Post-fix status (2026-12-31)

F3 is verified reachable rather than blocked: land-auction fields
(`fieldForParcel`) carry neither `zones` nor `managementZones` and pass the
state invariants, so the public dispatcher reaches `NO_MANAGEMENT_ZONES` and
returns the `soil_test` precision-grid enabling payload. Probe-08 and the new
dispatcher regression test verify it. F5 insufficient-cash payload on both
imagery paths is also verified.

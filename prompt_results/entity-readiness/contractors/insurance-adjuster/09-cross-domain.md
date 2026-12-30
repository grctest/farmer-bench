# 09 — Interaction with fields, herds, machines and staff

Verdict: **Fully functional** (no hidden cross-domain coupling). A claim reads policy state, `harvestLog`, `fields[].cropStand`, `state.events`, `programsState` documents and the ledger; it does not create work orders, require labour, mutate field inventory or herd state, and no sale outlet carries an insurance lien. The one optional lot gate (`lotId` on `report_crop_loss`) is a read-only safety check that refuses the report and never mutates inventory.

## Evidence matrix

| Check | Symbol / file | Result | Evidence |
|---|---|---|---|
| Claim reads fields/harvest only | `indemnityCentsFromPolicy` (`insurance-engine.ts:376`) | reads `state.harvestLog` + `state.fields[].cropStand` | source-verified |
| Does not mutate fields/harvest | `report_crop_loss` returns `{...state, insurance: {policies}}` + notice | no field/ harvest edit | source-verified |
| No work order created | `registry/insurance.ts` contains no `scheduled`/`workOrder` writes except `claim_prevented_planting` `scheduled` PP payment | no field work order | source-verified |
| No labour requirement | no `worker`, `crew`, `labour` references in insurance tools/engine | none | source-verified |
| No machine/herd dependency | `rg machine|herd|livestock` in insurance tool file → only generic schema keys | none | source-verified |
| Optional lot gate (refuse only) | `insuranceOutletLotDecision` (`registry/insurance.ts:101`) called at `:581`; returns same state + code | no inventory mutation | source-verified |
| No sale-outlet insurance lien | `rg insuranceOutletLotDecision` → only `report_crop_loss`; sale outlets use `lienSaleGuard` (lender), not insurance | insurance claims create no lien | source-verified |
| Event dependency | `claim_prevented_planting` reads `state.events`; `report_crop_loss` needs a field event only indirectly via `close_program_documents` proof-of-loss | read-only | source-verified |
| Program document dependency | `claimDocumentsFiledForCrop` (`insurance-engine.ts:1107`) reads acreage report + proof-of-loss markers | read-only | source-verified |
| Cross-domain ledger effects | premium/indemnity are ledger-only; `cropPolicyActiveFor` (`insurance-engine.ts:27`) feeds the lender `insurance_maintained` covenant | read-only cross-link | source-verified |
| Delinquent crop-claim void | `coverageVoidForFilings` (`insurance-engine.ts:1259`) reads `acreage_report` + `insurance_sales_closing` compliance filings | yes | source-verified |

## Trace

- **Tool/action & schema.** `report_crop_loss` accepts an optional `lotId`; the handler runs `insuranceOutletLotDecision` (food-safety/fuel outlet truth) and refuses with `LOT_REFUSED` when the lot is unsellable, without changing state.
- **Handler → engine.** Reads fields/harvest/events/documents; writes only `state.insurance.policies` and `state.notices` (or `programsState.funds` for prevented planting).
- **Scheduler/Night.** `insuranceSettlementNight` reads the harvest log and fields; `settleDuePreventedPlanting` reads fields/harvest and writes ledger + `programsState.funds` markers.
- **Observation/alert.** No insurance alert depends on herd/machine data.
- **Ledger/NAV.** Only the standard cash/other_income postings.
- **Invariants.** Cross-domain invariants (ledger balance, cash equality, harvest summary) are unaffected by claim reporting.

## Notes and gaps

- `cropPolicyActiveFor` is read by the lender covenant (`finance.md` "Lender covenants and collateral"); a cancelled/lapsed policy therefore has a cross-domain consequence on a covenant, which is intended.
- "Every sale outlet sees the same claim and lien-free status": an insurance claim creates no lien, so there is nothing for sale outlets to check. The only lot-level insurance interaction (`report_crop_loss` lot gate) is optional and read-only.

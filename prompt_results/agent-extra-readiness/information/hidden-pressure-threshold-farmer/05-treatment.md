# Stage 5 — Treatment

## Question

Do `spray_field` and `install_wildlife_control` mutate state and charge the ledger?

## Intended contract

`lat.md/precision-agronomy.md#Pest pressure:41-50` and `#Vertebrate pests:59-71`: threshold-driven treatments become real work orders/controls with cash and ledger effects.

## Evidence

- **Source-verified:** `src/farmbench/tools/registry/field-work.ts#spray_field:142` is registered and routed through the dispatcher; `src/farmbench/tools/registry/wildlife.ts#install_wildlife_control:104-137` is registered and calls `wildlife.ts#installWildlifeControl:570-662`.
- **Source-verified:** `installWildlifeControl:619-650` posts a balanced `crop_protection` debit / `cash` credit, appends a `WC-###` control via `uniquePrefixedId('WC', taken)` (`:614`), and updates `finance.cashCents` from `accountBalanceCents(ledger,'cash')`.
- **Runtime-probed:** seed-1 dispatcher `install_wildlife_control({controlId:'deer_fence'})` → `OK`, `controlId:'WC-001'`, cost `208,000¢`, cash delta `-208,000`, `economicPayback:false`, `economicPaybackAdvisoryOnly:true`, `netBenefitCentsPerAcre:-5200`.
- **Source-verified:** `get_wildlife_status` surfaces economics only for controls already installed (`:171-193`); no pre-install recommendation (Stage 6/F2). Crop-scouting setup in my dispatcher probe was blocked by `NO_CAPABLE_EQUIPMENT` (needs `configure_machine`), so `spray_field` was not exercised here.

## Verdict

**Mutation and settlement work; threshold gating does not.** Finding F1 in [findings-and-fixes.md](findings-and-fixes.md).

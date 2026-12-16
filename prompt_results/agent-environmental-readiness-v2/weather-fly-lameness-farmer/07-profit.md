# Stage 7 - Profit

## Assessment

- Husbandry has real economic stakes: fly-strike mortality, lameness culling, wool income, footbath and hygiene costs, and welfare premiums. All settle through herd health and the ledger (source-verified stages 2-6).
- The agent's edge is to time footbaths, fly control, shearing and hygiene against the hot/wet season. The mechanics reward it - except that a single footbath record can switch off all the penalties, inverting the incentive (pay once, ignore husbandry).
- No fixed-seed 365-day run was executed. Reference seeds are unprofitable (`docs/reference/scripted-year-baseline.json`) - committed-artifact.

## Assessment of the edge

The loop is live but gameable. Fixing the programme-active/gating logic is the highest-value change: penalties must depend on what is actually managed, never on the mere existence of a programme record.

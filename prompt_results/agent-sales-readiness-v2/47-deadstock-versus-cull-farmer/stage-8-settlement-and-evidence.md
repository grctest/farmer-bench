# Stage 8 — Settlement and evidence

Runtime probes prove a clean separation: deadstock costs cash, live culls earn cash.

**Runtime `[RP]` (seed 1).**
- `husbandry_task task=dispose method=renderer` → `OK`, 5,000c method cost, no revenue.
- `manage_livestock action=sell head=1` → `OK`, 114c net cash, engine quote 120c/head.
- Bogus dead scoped id → `OK` with no rejection (stage 7 gap).

**Committed artifact `[CA]`.** `docs/reference/scripted-year-baseline.json` → `lensCounterfactuals` has `47-deadstock-versus-cull-farmer`, seed `3`, `nav`, `deltaCents: 605000`, `pass:true`. Transform: `herdLens(..., { ...WEAK, valueCents: 0 }, ['culled','deadstock'])` at `runner/lifecycle-drivers-environmental.ts:1339-1345` — a herd-value proxy, not a disposal/sale replay.

**Bottom line.** The value-flow separation is real and observable. Remaining work is scoping validation (F-02) and the disposal hint (F-01); no phantom revenue path exists in current source.

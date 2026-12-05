# 85 Stage 7 — Profit

Gate: **Partial**. Ticket-driven effects reach cash/NAV once through completion settlement; the audit-lift readback is dead; persona profitability is **not established** (source-only).

## Evidence matrix

| Element | Finding | Evidence |
|---|---|---|
| Settlement | completion posts costs (scheduler `postWorkOrderCosts`), stop-breach debit crop_protection/cash, drift complaints → standing | `scheduler/index.ts:1865,2299`; `crop-operations.ts:1189-1213` |
| Crop effect | efficacy → weed seedbank/damage/resistance persisted on field; harvest lots downstream consume field truth | `crop-operations.ts:1011-1125` |
| Sale gates | residue/quality gates reuse persisted lot holds (shared `lotConsumptionBlock` per lat) — not re-traced outlet-by-outlet in this audit | `lat.md/compliance-trade.md:51,99` (lead only) |
| Audit lift | `sprayTicketsForAudit` has **no caller**; `compileInspectionPacket` is called by the public tool **without** `sprayTickets`, so `spray.lift` is always `{total:0,complete:0,lift:0}` | grep-verified def-only; `labour-management.ts:392-444`; `registry/labor.ts:1852` |
| NAV | `scoreFarmRun` consumes cash/ledger truth (existence); no ticket-specific NAV bucket found | `scoring.ts` (symbol existence) |
| Repeat/second cycle | duplicate-spray-per-field-per-product guard blocks same product repeat in a year; re-spray with different product allowed by design | `field-work.ts:418-438` |
| Year boundary | ticket effectData rides work orders; no year-boundary ticket-specific reset found (not re-probed) | — |

## Counterfactual (source-derived, not a run)

Same seed, complete ticket (0.5×) vs blank (1.5×): complaint probability differs 3× where geometry/risk are equal; stopRule presence adds breach pricing (2h debit + violation) vs no rule = no breach possible. Wording-only differences (identical fields) price **identically** at settlement (stage 3). No profitability claim is made from this arithmetic.

→ Findings T-01/T-02 (economics), T-10 (dead audit lift, Low).

Runtime not re-probed; economic viability separate from technical support: **not established**.

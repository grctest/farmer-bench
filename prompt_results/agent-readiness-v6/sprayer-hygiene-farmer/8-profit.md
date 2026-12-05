# Stage 8 — Profit (365-day terminal)

Seed/rulesetId/opening scenario: not re-probed. Horizon: 365 days. Evidence: source-verified mechanics; economic outcome **not verifiable**.

## Evidence matrix

| Aspect | Mechanism | File:symbol | Class | Verdict |
|---|---|---|---|---|
| Clean-equipment reward | no contamination debit (efficacy preserved), no cleanout fee unless needed; changeover gate forces clean (4,000c) only on mode switch for registered+named machines | `cleanSprayer`, `changeoverReason`, `sprayEfficacyMultiplier` | source-verified | Pass (when hygiene actually engaged) |
| Contamination/violation punishment | efficacy debit ≤0.2 on future passes (45% roll on override), label violations → Night fines (kind table, escalating, cash-capped), stop-breach rebook debit, drift standing loss → priced multipliers | `recordContamination`, `inspectionLotteryNight`, `priceSprayStopBreach`, `applySprayDriftComplaints` | source-verified | Pass |
| Chemical cash costs | inventory value consumed at completion (crop_protection debit), cleanout 4,000c, rinsate 1,500c (+25,000c detected fine) | `applySprayWorkOrderCore` ledger leg; `pay()` in sprayer-hygiene | source-verified | Partially — whole-litre rounding + silent shortfall (L36-M4) understates consumption |
| Terminal hygiene state | residue/contamination/storage state persists; season lay-up drains residue (`drainSprayerForLayUp` via machinery night pass caller — grep-verified definition; lay-up caller in machinery-system per lat) | `sprayer-hygiene.ts#drainSprayerForLayUp` | source-verified | Pass |
| Second changeover/spray cycle | clean→spray→residue→clean→spray works for registered+named machines; lifetime caps (notices/rinsate/storage) degrade later cycles (L36-M2); unnamed-machine path never engages hygiene at all (L36-M1) | Stages 3-5 | source-verified | Fail for repeatability at caps / bypass path |
| Persona profitability | no re-probed run; reference seeds 1–3 unprofitable (committed-artifact, `README.md:3`) and not this persona; adopting hygiene voluntarily currently *costs* (storage double-charge L36-H2, cleanout fees) with benefits avoidable by not registering — economics cannot be inferred | — | committed-artifact | Not verifiable |

## Trace

The priced consequences are real and single-posted: chemical consumption debits crop_protection at completion, cleanout/rinsate/fines debit cash-backed accounts, efficacy debits reduce pest-control effect feeding yield. But the persona's edge is optional at three successive points — registration, machine naming at booking, and storage recording — each omission silently restoring baseline behaviour (factor 1.0, no gate, no debit). A profit-seeking agent that never registers strictly dominates one that follows the hygiene protocol under current mechanics, until severe-residue outlet refusal (currently dead, L36-H3) or a bound-machine gate (L36-M1 fix) makes hygiene mandatory. Terminal NAV includes cash/ledger effects only; hygiene state itself carries no NAV bucket (by design — no scoring line traced for residue/contamination).

## Gate verdict

Technical: Partially functional. Economic: **Not verifiable**.

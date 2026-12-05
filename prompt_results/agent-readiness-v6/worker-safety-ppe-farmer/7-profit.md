# Stage 7 — Profit

Gate verdict: **Not demonstrated economically** (source-derived arithmetic;
no runtime). Technical settlement is sound; the persona's edge is mostly
penalty avoidance and gate enablement, not positive injury EV.

## Evidence matrix

| Flow | Tool/symbol | Cash effect | NAV effect | Evidence |
|---|---|---|---|---|
| Certification exams | attemptCertification 6,000c/attempt (workforce.ts:49) | professional_fees/cash | sunk cost | source-verified |
| Plain training | train_worker TRAINING_COST_CENTS | professional_fees/cash | sunk | source-verified |
| PPE purchases | buyPPE profile cost × qty | equipment/cash | equipment is a ledger account; no inventory asset scored for PPE stock (no scoring consumer found) | source-verified |
| Labour filing penalties | fileLabourFiling / Night obligations | fines/cash up to caps 45–60k per filing | cash down | source-verified |
| Safety incidents (denied bin entry, one path) | recordSafetyIncident 5,000c (safety.ts:156) | professional_fees/cash-or-payable | cash/AP down | source-verified |
| Dust/fire bin loss | recordBinEntry 10% value + 2% qty | inventory value down, losses debit | NAV down via inventory | source-verified |
| Injuries → comp claims | workersCompClaimCents / farm share | insurance/cash | cash down | source-verified |
| Payroll + premium | pay_payroll | labor + insurance debits | cash down | source-verified |

## Source-derived arithmetic (impossibility/EV bounds, not runtime claims)

- Worker injury base rate (uncertified, 8h+, no fatigue): night incident
  draw uses `safetyIncidentRate(certified, 0.0002, fatigue, ppe)`
  (labor-system.ts:270) — annualized ≈ 1−(1−0.0002·heat·ppe·(1+fat/100))^365
  ≈ 7% at factor 1, ≈2.5% at applicator factor 0.35. Ergonomic adds ≤0.002/night
  beyond 6h (cap) ≈ up to ~50%/yr only for chronically >6h repetitive crews
  at the cap; typical 8h shift: extra=2h → 0.00016·(1+fat/100)·ppe ≈ 0.006%/night.
  Even valuing a minor claim at the deductible-scale and a major at schedule,
  expected annual comp saving per worker from the strongest PPE
  (≈4.5pp injury-probability reduction) is on the order of hundreds-to-low-
  thousands of cents — **below the 6,500c applicator_respirator and 4,500c
  respirator purchase prices as pure insurance**. PPE pays primarily because
  spray/machine bindings *require* stock (activation gates), i.e. as an
  enabling licence, not an EV-positive hedge. Source-derived, labelled as such.
- Certification: 6,000c/exam, pass≈0.7·skill-factor, halves incident rate and
  ×0.75 ergonomic — expected injury saving has the same order-of-magnitude
  problem per certificate; value is concentrated in spray/CDL enablement.
- Penalties avoided are the one clearly positive leg: filing on time costs
  0; missing all three filings costs up to 45,000+50,000+60,000c plus
  follow-ups, charged automatically at Night once the seam exists. A
  "do nothing" farm that never touches the seam may dodge even these
  (stage 6 early-return) — the penalty-avoidance edge is real only against
  engaged farms.
- Injured-worker lost labour: injury sets daysRemaining 2/4 (minor/serious,
  labor-system.ts:265/290) during which the worker is unavailable for new
  binding; wages remain payable per notice text (1136). Owner injury blocks
  owner tools with recovery guidance — opportunity cost is real but
  unpriced in NAV beyond sick-pay/urgency-hire premium.

## Separation

- **Technical:** settlement double-entry verified per flow above; cash
  re-derived from ledger in most handlers (pay_payroll exception, stage 6).
- **Economic:** no fixed-seed persona run exists in evidence (not re-probed);
  generic reference profitability (README: seeds 1–3 scripted driver) does
  not measure this persona. Verdict: **economic viability not demonstrated;
  standalone injury-prevention EV is negative at published rates, positive
  only as compliance/gate enablement.**

## Gate summary

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ (rates move) · Observable ✓ ·
Settled ✓ (once-only postings) · Repeatable ✓ · Economical ✗ (not demonstrated).

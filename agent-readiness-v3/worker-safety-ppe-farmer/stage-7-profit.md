# Stage 7 — Profit

Intended behavior: over a fixed-seed 365-day season, safety spend (certifications, PPE, careful bin entry, timely filings, comp cover) should protect NAV by avoiding injury claims, lost labour, smoke-damage losses and fines, so that a zero-harm crew is an economic edge. The persona's whole premise is that "injury prevention is live and economical" (`prompts/46-worker-safety-ppe-farmer.md` sections 3.7 and 5).

## What works now

- **The clock and settlement run to completion.** A seed-1 probe advanced the full year: `end_phase` cascades reached `clock {yearIndex:1, day:1, ticks:1460}` (365 days x 4 phases). Every safety action observed in earlier stages posts balanced ledger entries: PPE cost (`equipment`/`cash`), exam fee (`professional_fees`/`cash`), late-filing fine (`fines`/`cash`), bin dust loss (`losses`/`inventory`), comp premium/claim (`labour`/`cash` or payable). These are real NAV movements, not notices.
- **Safety spend is cheap and measurable.** A respirator costs 9000c and moves the hazard factor 1.0 -> 0.5 (`src/farmbench/engine/labour-compliance.ts:95-123`); a certification exam costs `CERT_EXAM_COST_CENTS` (`src/farmbench/engine/workforce.ts:423-465`); comp cover costs a rate on payroll and caps the farm's claim share at the deductible (`src/farmbench/engine/labour-management.ts:742-791`). A safety manager can afford all of them from the 10,000,000c opening cash.
- **Exposure is punitive where it is wired.** Denied/allowed high-risk bin entries can cost 10% of a lot's value (`src/farmbench/engine/bin-entry.ts:30-33,84-106`); worker injuries generate comp claims and 2–4 days of lost labour (`src/farmbench/engine/labor-system.ts:136-147,788-837`); late filings and uncovered claims charge real cash (`src/farmbench/engine/labour-compliance.ts:157-182`; `workersCompFarmCostCents`).
- **NAV is computed from the same postings.** `get_nav_breakdown` reported all components summing to the total (seed-1: total 21,178,013c = cash 4,593,345 + machinery 10,630,000 + structures 6,500,000 + inventory 306,668 + livestock 48,000 minus obligations 900,000), consistent with `lat.md/scoring#NAV and outcomes`.

## What is broken or missing now

- **A fixed no-op seed-1 year loses money; there is no profitability floor.** Opening NAV 26,586,000c -> terminal 21,178,013c (about -$54k). Cash fell 10,000,000c -> 4,593,345c. This is the documented cross-persona residual: "fixed-cost/yield calibration leaves every reference seed ~$50k in the red with no profitability floor" (`lat.md/agent-readiness.md#V2 re-analysis (current implemented state)`; `README.md:3-7`). A pure safety strategy that does not farm cannot earn revenue, and the benchmark does not currently demonstrate that safety spend pays for itself even when paired with production. This is finding **WSP-7**; it requires external economic data, not an arbitrary constant.
- **Safety is not offered as a profit lever.** `get_profit_levers` / `visibleProfitOpportunities` has no PPE, certification or compliance-filing entry (grep of `src/farmbench/engine/profit-opportunities.ts` for safety terms returned no matches), so the agent is not told that cheap protection avoids priced downside. **WSP-7.**
- **The safety ROI is hard to attribute.** Injury, heat and strain probabilities are small (base worker rate 0.0002 before fatigue/heat; owner base 0.002 + terms), so on a single fixed seed the agent may never see an injury and PPE can look like pure cost. That is a calibration/evidence issue rather than a wiring bug — the discount is applied to the draw (`src/farmbench/engine/labor-system.ts:125-135,299-321`). Info-level.
- **The new bin-entry crash (WSP-1) can end a season early.** A single accepted `bin_entry` with a mistyped `lotId` invalidates state and prevents further phase advances (`src/farmbench/engine/bin-entry.ts:136`), so the profitability trace itself cannot complete. This makes WSP-1 a profit-path blocker as well as a correctness defect.

## Exact fixes

- Supply external fixed-cost/yield calibration and a profitability floor before treating any persona (including this one) as a proven-playable scored benchmark (`lat.md/agent-readiness.md#Post-v2 remediation pass`; `README.md:3-7`). Do not fabricate constants locally.
- Add safety levers to the profit-opportunity catalog (`src/farmbench/engine/profit-opportunities.ts`) with `tool`, `label`, `requires`, e.g. `buy_ppe` ("cut injury hazard for crew and owner"), `file_labour_compliance` ("avoid dated fines"), so gains are discoverable.
- Fix WSP-1 first so a mistyped lot id cannot terminate the season.
- Consider publishing per-season safety accounting (PPE spend, cert fees, fines, comp claims, dust losses avoided) on the result card so the economic effect of the strategy is auditable rather than inferred from NAV alone.

**Stage verdict:** settlement is real and exposure is priced, but the current economics do not reward the strategy on a fixed seed, and safety is invisible to the profit-lever surface. See WSP-7 and WSP-1.

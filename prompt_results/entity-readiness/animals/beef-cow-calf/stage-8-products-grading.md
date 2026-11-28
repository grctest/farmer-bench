# Stage 8 — Products and grading

Verdict: partial. Evidence: source-verified.

Products: beef-calf at 150,000¢/head and cull-cow at 140,000¢/head (`catalog/data/products/livestock.json`), plus manure at 2¢/kg. `processorDeliveryAcceptance:738` derives calf/cull grades from persisted weight, EPD-driven frame, welfare and health (`livestock-processing.ts:792-800`), and `livestockSaleGate:274-411` gates shipment; caller grade/price labels are ignored. A withdrawn or diseased animal cannot ship as a premium calf/cull cow.

Gap (C-F4): the agent cannot see the grade or quote before sale — `get_herd_status` exposes condition/readiness but no `calfGrade`/`cullQuote` field.

# Stage 9 — Profit, invariants and repeatability (postharvest lines)

Verdict: **not verifiable** (source-only). Evidence class: **source-verified** for mechanics; **no runtime-probed evidence**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Cost stack | Capital from profile; labour at 30¢/min; energy at 1–3¢/kg; trim loss 1–4% | `engine/postharvest.ts:40–80, 444–451` |
| Revenue basis | Premium is capitalized into lot value; sale at register/graded quote through two outlets | `postharvest.ts:461–471`; `market-channels.ts:928–944`; `markets.ts:158–190` |
| Spoilage cost | 60% haircut after 7 dated days, cash-neutral loss entry | `postharvest.ts:572–622` |
| NAV | Line structure counted once; graded/processed lots in inventory bucket | `engine/scoring.ts#computeNav`; `postharvest.ts:372–382` |
| Invariants | Line cap and processed-day key cap checked in state invariants | `invariants-extra.ts:131`, `postharvest.ts#pruneProcessedDays` |
| Repeatability | Lines and lots are persistent state; suffix loop prevents id collision across cycles | `postharvest.ts:475–483` |
| Profitability | **no fixed-seed run**; per-line gross arithmetic only | source-derived |

## Complete trace / arithmetic (source-derived, not executed)

- For a full-capacity `wash_pack` day: 4,000 kg × 0.97 kept = 3,880 kg; labour = 4,000 × 0.8 × 30 / 60 = 1,600¢; energy = 4,000 × 1 = 4,000¢; total 5,600¢. The source value premium is 18% of the consumed lot's booked value, capitalized into the lot (PH-01) rather than posted as revenue.
- `hydro_cooler`: 6,000 kg, 12% premium, 900,000¢ capital; `forced_air_cooler`: 5,000 kg, 10%, 700,000¢; `grader_sizer`: 8,000 kg, 22%, 500,000¢. All four are reachable with one build each under the eight-line cap.
- A second season keeps installed lines, structures and graded-lot ids in persisted state; suffix disambiguation prevents an id collision — **source-derived**, not observed.
- Guard paths (stages 2, 3, 8) fail without posting cash or lots, source-verified.
- **Technical support**: partially functional (PH-01/PH-02/PH-03). **Economic viability**: not verifiable — no authorized dispatcher probe, and committed-artifact reference profitability is whole-farm, not line-specific.

All applicable mechanics are wired; terminal-state and profitability claims are explicitly **not** made.

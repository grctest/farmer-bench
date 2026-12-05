# Stage 7 — Profit

Verdict: **Not verifiable** (source-only; no seed run). Technical/economic split below.

## Evidence matrix

| Arm | Direct cost (traced) | Night charges avoided/incurred | Risk/standing effect | File:symbol | Class |
|---|---|---|---|---|---|
| Prompt predation render | 1800c/duty | compounding + sampled duty (22000c if sampled) avoided | disease ×0.75, predation ×0.85 (permanent seam) | `predation.ts:145-150,531-563` | Cheapest safe arm |
| Prompt predation bury | 600c/duty | same charges avoided | factors 1.0/1.0 | `predation.ts:157-162` | Cheapest cash arm |
| Prompt predation compost | 400c/duty, no bedding gate | same | 0.85/0.90 | `predation.ts:151-156` | No fresh-pile rule |
| Prompt husbandry render | 7500c timely (2500+5000) | same charges avoided | factor 1.0 (no seam set) | `animal-care.ts:692-706`; `care.ts:128-133` | Strictly dominated |
| Prompt husbandry compost | 4000c timely, needs bedding ≤30d | same | factor 1.0 | `animal-care.ts:673-698` | Dominated vs predation compost |
| Late (either door) | +15000c flat fine (husbandry door) | compounding ≤30000c/Night-herd by daysLate | neighbour complaint standing | `livestock-husbandry.ts:1454,1645-1662` | Flat vs head |
| Neglected | 0 direct | compounding (cash-clamped) + sampled 22000c duty + outbreak draw | complaint events; `enteric` if drawn | stage 4/6 | Bounded |

## Trace (source arithmetic only)

- Prompt disposal is cheap relative to neglect **only if pairing actually
  clears**: next-day disposal of a single-death movement stops compounding
  (stages 2–4). Same-day disposal does not pair (DS-G2a) and batched Night
  mortality clears with one duty (DS-G1) — the profit ordering inverts at
  the edges: mass mortality is cheapest per carcass, single daytime deaths
  cannot be cleared same-day at any price.
- Late husbandry disposal pays method + 15000 flat **and** may already have
  paid compounding Nights (separate authorities, stages 4/6) — double
  punishment is by construction, not capped jointly. Neglect cost is
  cash-clamped at finance Night (fine ≤ cash), so a cash-poor farm’s
  neglect is partially forgiven by clamping while a cash-rich farm pays in
  full (1704-1707).
- No catalog/reference profitability transfers (prompt §2; `README.md:3`
  scripted driver unprofitable seeds 1–3, different persona). No 365-day
  disposal run was executed.

## Separate results

- **Technical support:** Partially functional (stages 1–6).
- **Economic viability:** Not verifiable; traced arms show the husbandry door
  strictly dominated and neglect flat-priced regardless of head count.

# 98 Stage 8 — Profit and repeatability

Seed `1` / single ruleset / 365d. Runtime not re-probed; arithmetic is **source-derived**.

## Where the money goes (trace)

- Hire: surge cost to `labor`/`cash` (stage 2). Crew booking: `max(45,000c/day × days, 48,000c × acres)` to `contractor_expense`/`cash` (`harvest-logistics.ts:150-173`) — for cut_flowers the acre term dominates.
- Cut completion: wage-payable posting (employed operator + gloves + cap) **or** cash fallback `48,000c × acres / bookedHoursFactor` to `labor`/`cash` (`crop-completion.ts:1545-1580`). Both can fire on the same cut that already paid a crew booking (SL-10).
- Value haircut: lot value × `bookedHoursFactor` where hours = min(24, 12 × acres) → 0.667 at 1 acre, 0.5 floor at ≥2 acres (`labor.ts:188-203`) — independent of crew size, skill, fatigue (SL-07/SL-12).
- Revenue: bunch sales at grade-adjusted quote capped by booked value (98 shares the 97 VA-08 cap on direct sales; `settle_florist_demand` likewise caps at booked via `settledLotPriceCents`, `flower-enterprise.ts:348-359`).

## Repeatability

Second seasonal cycle: hiring/cutting mechanics are year-generic (once-key includes yearIndex); cut counter resets per crop year (`crop-completion.ts:1364-1372`). Year-boundary persistence of workers/ fatigue is generic Night behaviour. No second-cycle blocker found in source — but every cycle re-pays the same double-charge and haircut seams.

## Verdict

| Axis | Result |
|---|---|
| Technical | **Partially functional** — generic labour loop live; flower-specific labour semantics (specialty, skill effect, standing cutting duty, crew-linked commitments) absent or bypassable |
| Economic | **Not established** (no runtime; double-charge + haircut are source-verified drags, magnitudes unprobed) |

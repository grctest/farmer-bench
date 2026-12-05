# 94 Stage 8 — Profit and payback

| Gate | Evidence |
|---|---|
| Exposed | `get_flower_enterprise_budget` (`diversification.ts:564-596`) → `flowerEnterpriseBudget` (`flower-enterprise.ts:576-644`). |
| Effective (scope defect HI-C) | `marginCents = revenueCents − (labourCents + coolerCents)` (`:621-632`); cooler = build + operating memos (`:193-213`); revenue = `crop_sales` credits for crop (`:176-191`). **Excluded:** transplant/seed, protected-structure capital + nightly energy, irrigation/fertigation, pollination rental, land. Tool description lists components (`diversification.ts:569`) but calls the residue "margin" — a high-input agent reading it as enterprise profit overstates payback. |
| Source arithmetic (not runtime) | Greenhouse capital 6,000,000¢/covered acre + cooler 400,000¢; protected energy 900¢/night ≈ 328,500¢/yr before climate energy (`protected-cultivation.ts:17-25`). Gross ceiling (catalog, estimate/low): cut_flowers 12,000 bunch/ac × 650¢ = 7,800,000¢/ac (`cut_flowers.json:41-48`) — a ceiling, not an expected yield. |
| Settled/durable | NAV via `scoreFarmRun`/`detailedNavSync` (`nav.ts:78-80`); structures/inventory inside buckets (`scoring.ts:70-116`). No flower NAV bucket (see 95 MX-B; here it only blurs payback). |
| Repeatable | Second cycle: stand reset per cut, final cut clears stand; year rollover replay guard exists (`assertFlowerCutRolloverReplay`). Runtime repeat **not probed**. |

**Stage verdict: Partial (technical); economic viability Not verifiable.** No source path proves
365-day payback; README reference losses (seeds 1–3) are a different driver (committed-artifact).

# Stage 7 — Profit and boundary

Seed 1 (not executed — source-only) · single ruleset · default opening · 365d · not re-probed.

## Bearing impossibility (source-derived arithmetic, proof)
`age = yearIndex − establishedYearIndex + 1`; harvest requires `age ≥ bearingAgeYears` (`#harvestBlock` L863-864). Established year 0 ⇒ age 1 throughout the 365-day scored year.

| Crop | Bearing B | First bearing yearIndex | In 365d? | Establish ¢/ac | Max realizable ¢/ac (yield×price, pre-quality/training) | First-harvest max vs establish |
|---|---|---|---|---|---|---|
| apple | 4 | 3 | **No** | 1,800,000 (×costFactor) | 20,000 lb × 45¢ = 900,000 | < establish even at bearing |
| grape | 3 | 2 | **No** | 2,200,000 | 8,000 × 80¢ = 640,000 | ≪ establish |
| peach | 3 | 2 | **No** | 1,500,000 | 15,000 × 50¢ = 750,000 | < establish |
| cherry | 5 | 4 | **No** | 2,000,000 | 10,000 × 90¢ = 900,000 | < establish |
| strawberry (provisional) | 1 | 0 | Yes | 600,000 | 14,000 × 110¢ = 1,540,000; ×50% haircut = 770,000 ceiling | > establish only before quality/care drags |

Training factors (yield/cost): open_center 1/1, vertical_shoot 1.08/1.05, pergola 1.15/1.18, spur_pruned 0.96/0.92 — none rescues the tree-crop gap (best peach: 750k×1.15=862k vs 1,500k×1.18=1,770k). Care costs per acre-year (prune+thin): apple 56k, grape 54k, peach 52k, cherry 54k, strawberry 30k ¢ — they only deepen tree-crop losses in-year. This **proves** F17-01 for young blocks without runtime claims, and is a finding to report, not a horizon change (per prompt §5).

## NAV bases (source-verified, no double count)
- Holding: pure-perennial fields have no CropStand ⇒ `scoring.ts#cropAssetValues` perennial bucket = 0 for blocks; block value sits **once** in structures (`PERENNIAL-<field>` resale, worn −0.5 condition/mo ⇒ ~94% after 12 mo). `crop-valuation.ts#perennialStandValueCents` applies only to perennial *stands* (annual-stand valuation kind), a different seam — prompt’s distinguish-watch confirmed, no duplicate/missing NAV for blocks beyond the worn-resale decay of a maturing asset (F17-AUD-04).
- Realizable: fruit lot valueCents in inventory until sold (then cash). Terminal liquidation (`terminalSettlementPayout`) haircuts structures/inventory/perennialStands buckets separately — structure and unsold lot are distinct assets, correctly not summed twice for the same thing.

## The strawberry cycle (source-derived)
Per acre, open_center, care skipped: quality ≈ (0.25+1/1.5)×0.85×(0.97–1.0) ≈ 0.76–0.78 → grade US No.2 (×0.85); qty ≈ 10,700 lb; unhaircut ≈ 1,000,000¢; haircut 50% ⇒ ~500,000¢ fruit cash. Cash cycle: −600,000 establish, +~500,000 sell, +~600,000 salvage (same-month removal, wear ≈0) ⇒ **≈ +500,000¢/acre/cycle with establishment fully refunded**. With prune+thin done (30k¢/ac, quality ≈0.90, US No.1): fruit ≈ 695,000¢ ⇒ ≈ +665,000¢/acre/cycle. Owner hours: establish 4 + harvest 3 + remove 2 = 9h (sell uncharged) ⇒ ≥1 cycle/day when the wellbeing seam is present (12h cap per comment in `labor.ts#OWNER_OPERATOR_BANDS`); unbounded by owner hours when seam absent. Lot-id/history guards reset on re-establish (new block, sold lot consumed). This is a repeatable money mint (F17-AUD-01, Critical) — and even a single cycle makes establishment cost economically irrelevant, which no perennial enterprise should satisfy.

## Persona economics (separate from technical)
- Apple/grape/peach/cherry agent following warnings: correctly *does not establish* (or establishes and grub-exits near cash-neutral minus wear/care). No in-horizon profit path exists; technical support for harvest/sale in-horizon = **absent by arithmetic**.
- Strawberry agent: one honest cycle (establish → care → harvest after thin window → sell → keep block to terminal) is marginal: fruit 500–695k¢ vs care 0–30k¢ and ~6% structure wear (~36k¢) ⇒ small positive NAV delta before household/other farm costs, at provisional (unverified) yield/price with 50% haircut. The *exploitable* cycle above is not a viability claim.
- Generic reference profitability (committed, unprofitable seeds 1–3, different driver) proves nothing for this persona either way.

Stage verdict: **Not functional for apple/grape/peach/cherry in-horizon (structural); Partially functional/provisional for strawberry with a Critical exploit.** Technical: Partial. Economic: not viable (tree crops) / not established (strawberry, exploit aside).

# Stage 8 — Settlement and evidence

The final question is whether animal-product value actually lands in cash, receivables, NAV or buyer standing. The mechanics do: wool and fish sales post cash, processing posts receivables that are later collected, lot values feed NAV, and buyer standing moves on sales and residue failures. The evidence gap is that the committed seed-1 reference year is profitable but is a crop-and-layer script with one harvested crop lot and no wool/fish/carcass grade lot, and the live probe in this environment exited before producing a season.

## What works

- `sellLivestockProduct` posts a balanced ledger entry (`cash` debit against `inventory` book value and `livestock_sales` gain/loss), resyncs `finance.cashCents` from the ledger, and calls `recordSaleReputation(..., 'processor', revenueCents)` for buyer standing (`src/farmbench/tools/livestock/registry-livestock-sales.ts:612-685`). `sellFish` does the same for fish lots (`src/farmbench/engine/animal-enterprises.ts:697-737`). [[lat.md/finance#Ledger]]
- Processing value is recognized immediately as `receivables` and only later converted to `cash` in the fixed night order (`src/farmbench/tools/livestock/registry-livestock-depth.ts:524-540`; `src/farmbench/tools/registry/markets.ts:1556-1572`; `src/farmbench/engine/market-system.ts:637-702`). This is a genuine two-stage settlement, not a notice.
- Lot value reaches NAV: `lotNavLines` carries `valueCents` and `grade` for every inventory lot (`src/farmbench/engine/zone-observability.ts:250-289`), `computeDetailedNav` is exposed by `get_nav_breakdown` (`src/farmbench/tools/registry/observability.ts:789-827`), and `scoreFarmRun` consumes `lotNavLines(state)` (`src/farmbench/engine/scoring.ts:28,1070`). [[lat.md/validity-evidence#Baselines]]
- Residue rejection writes a `fines`/`cash` posting and lowers `livestock_buyer` standing by 10; certification fraud, welfare and milk grading adjust the same sale path's result data (`registry-livestock-sales.ts:282-347,438-550,720-724`). [[lat.md/marketing-channels]]
- The committed artifact `docs/reference/scripted-year-baseline.json` records seed 1 as `completed`, opening NAV 21,166,000 → terminal 21,601,967 cents, `profitCents: 435,967`, `profitable: true`; seeds 2 and 3 are also profitable. The scripted driver is deterministic and provider-free (`README.md:5,44,48`), so this is real reproducibility evidence — but only for the shipped script. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **No evidence for this persona.** The baseline's `driver` is `scripted_farm_year` and it reports `harvestedCropLots: 1` with no wool, fish or carcass lot counts (`docs/reference/scripted-year-baseline.json:4,22`); there is no seeded animal-grade scenario or driver, so the +$4,359.67 seed-1 profit does not demonstrate that grading pays. [[lat.md/agent-readiness]]
- **Grade premiums are not attributed in scoring.** NAV carries the lot's `valueCents` as an undifferentiated total (`zone-observability.ts:282-288`, `scoring.ts:1070`); the only explicit grade book factor is honey-specific `HONEY_GRADE_FACTORS` / `HONEY_GRADE_BOOK_CENTS` (`scoring.ts:188-197`). No report decomposes wool, fish or carcass grade into a NAV delta the agent could optimise.
- **The runtime probe failed.** The one attempted `bun run farmbench run --driver scripted_farm_year --seed 1` printed `Canonical JSON does not allow values of type undefined` and exited 1; the shared brief additionally documents `EIO reading .../core/rng.ts`. No dispatcher-observed sale, receivable or NAV movement was available for this audit, so the settlement claims above are source-verified and artifact-backed only. [[lat.md/validity]]
- **Profitability cannot be attributed to the grade edge even in principle today**, because wool/carcass grades are fixed `A` (stages 3 and 5) and dressing yield is a constant (stage 7); only fish grade can move cash, and fish is off-catalog and its care tool is not schema-reachable (stage 4).

## How to fix

- Add a seeded `animal_product_grading` driver/scenario that shears wool, grows and cares for fish, processes a feedlot animal, and sells all three; publish profit, cash, receivables, NAV and buyer-standing deltas per product in a new reference artifact.
- Add a grade-attribution NAV/reporting bucket for wool, fish and carcass lots (analogous to `HONEY_GRADE_FACTORS`) so counterfactual grade improvements are measurable in the score.
- Restore fixed-seed CLI/dispatcher reproducibility (the `undefined` canonical-JSON failure and the brief's EIO path) and re-run the probe before treating any grade-to-cash claim as runtime-confirmed. [[lat.md/validity#Calibration and performance]]
- Keep the profit floor and fixed-cost/yield calibration work separate: the baseline being profitable does not make an unwired grade live. [[lat.md/validity-evidence#Baselines]]

## Evidence

Source-verified: `registry-livestock-sales.ts:612-685`; `animal-enterprises.ts:697-737`; `registry-livestock-depth.ts:524-540`; `registry/markets.ts:1556-1572`; `market-system.ts:637-702`; `zone-observability.ts:250-289`; `observability.ts:789-827`; `scoring.ts:28,188-197,1070`; `docs/reference/scripted-year-baseline.json:4,16-24`; root `README.md:5,44,48`. Probe: `bun run farmbench run --driver scripted_farm_year --seed 1` → `Canonical JSON does not allow values of type undefined`, exit 1 (see folder README); no live model provider used.

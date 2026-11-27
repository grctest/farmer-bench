# Stage 8 — Products and quality grading (honey + pollination)

Verdict: **Partially functional** (Exposed ✓, Reachable ✓, Executed ✓, Effective partial — HB-01/HB-07, Observable ✓, Settled partial — HB-01, Repeatable ✓). Findings: HB-01 (caller-controlled grade at harvest), HB-07 (sensitivity drift).

## Public tool/action and exact schema

| Tool / action | Schema |
|---|---|
| `manage_bees action=harvest` (mint `honey_extracted` lot) | Generated closed `manage_bees` schema; `moisturePct`, `floralPurityPct`, `smokeTaintPct`, `tempC`, `humidityPct`, `days`, `crystallized` all admitted via `COMMON_TOOL_ARG_KEYS` + `V3_HANDLER_ARG_KEYS` (which includes `ENV_READINESS_HANDLER_ARG_KEYS:48-130`) |
| `manage_bees action=clean_storage` | Same schema; removes 25% smoke taint (`SMOKE_TAINT_MITIGATION_PCT`, `bees.ts:83-84`) |
| `manage_bees action=grade|honey_grade` | `manageBeesGrade` (`registry-livestock-bees-actions.ts:1169-1209`) |
| `sell_product product=honey_extracted` | `marketsToolEntries` `sell_product` (`tools/registry/markets.ts:540-545`), closed schema with `product`, `qty`/`quantity`, `channel` |

## Registration and availability predicate

`manage_bees` has no state predicate; `sell_product` is in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:485-495`) and gated by `hasDomain(state,'livestock')` — honey colonies activate `apiary`/`bees` but **not** `livestock` (`active-domains.ts:16-18`), so a pure bee farm must reach `sell_product` through another route. `tools/livestock/apiary.ts#invokeApiaryTool:27-35` adds a honey-specific withdrawal check for `sell_honey`/`sell`/`trade`, and `get_apiary_quality` (no predicate) exposes grade.

## Handler

`harvestApiaryHoney` (`registry-apiary-harvest.ts:54-402`) requires evening phase, extracts up to capacity, computes a lot grade as the worst of per-colony grades and stored-quality grades (`:237-256`), mints a graded lot with `valueCents = baseValueCents × multiplier` (`:257,340-353`), and posts inventory/livestock_sales/labor/cash entries (`:321-335`).

**HB-01:** the per-colony grade inputs are `numberArg(input,'moisturePct', entry.honeyMoisturePct ?? 17.5)`, `floralPurityPct`, `smokeTaintPct`, `tempC`, `humidityPct`, `days` and caller `crystallized` (`:191-236`). Those caller values are written back into the apiary entries (`honeyGrade`, `honeyMoisturePct`, `honeyFloralPurityPct`, `storedGrade`, `:283-305`) and therefore also feed the sale-path state-derived multiplier (`registry-livestock-sales.ts:173-191,403-430`). By contrast, `sellLivestockProduct` ignores caller `moisturePct`/`honeyGrade`/`smokeTaint`-style labels (`:267-281`) and `registry-livestock-bees-storage.ts:39-51` explicitly rejects caller `smokeTaintPct` — so the harvest path is the inconsistent, exploitable outlet.

## Engine mutation

`honeyGrade` (`engine/apiary-quality.ts:123-175`) implements the published grades: A ≤18.6% moisture & ≥90% purity, B ≤20% & ≥80%, C ≤22%, else `processing`; residue violation → processing; smoke taint ≥25% → processing, A+taint>8 → C, A+any taint → B, B+taint>8 → C. Multipliers are `{A:1, B:0.9, C:0.72, processing:0.4}` (`:159-164`). `SMOKE_TAINT_ONSET_INDEX = 55` (`:46`) drives accumulation via `smokeHoneyTaintRisk` (`:73-85`) in `bees-winter-storage.ts:89-105`; storage quality downgrades via `apiaryStorageQuality` (`:299-352`).

Pollination product: fee is engine-derived `calibratedPollinationFeeCentsPerHive()` = 7,750¢ midpoint of 6,500–9,000 (`calibrated-livestock.ts:283-350`), with a seeded ±10% bid factor (`registry-apiary-contracts.ts:145-152`); the catalog 5,000¢ field is not read by any live path (HB-11).

## Scheduler / Night caller

Grade state is computed in the apiary tick (`bees.ts:1143-1163,1194-1196`) and refined at harvest; smoke taint accrues on smoky days at Night (`bees-winter-storage.ts:93-104`). No separate grading system exists.

## Persisted state and invariants

`honeyGrade`, `storedGrade`, `honeyMoisturePct`, `honeyFloralPurityPct`, `smokeTaintPct`, `buyerStanding`, `chainAudit` persist on each apiary entry (`bees.ts:185-211`); invariants validate grade enum, moisture/purity bounds, standing and bounded audit rows (`invariants-livestock.ts:343-412`). Lot `grade` is persisted on inventory (`registry-apiary-harvest.ts:343-352`).

## Observation / alert

`apiaryAlerts:666-674` warns at smoke taint ≥55; `get_apiary_quality` reports grade, moisture, standing and chain audit (`foundation.ts:547-596`); `buildObservation` exposes honey grade (`observe.ts:203,349-357,1143`).

## Ledger / NAV settlement

Harvest books the graded value into `inventory` with a `livestock_sales` credit and extracts the wage (`registry-apiary-harvest.ts:321-335`). Sale-side multiplier combines state-derived apiary grade, lot grade and band premium (`registry-livestock-sales.ts:403-430`). NAV adds a signed honey-grade bucket (`scoring.ts:379-385`, `environmentalQualityBreakdown`). HB-01 lets caller harvest arguments override all of this.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | Grade/harvest/clean actions present in closed schema | source-verified |
| Reachable | Pass | Capacity, phase, cash, withdrawal gates | source-verified |
| Executed | Pass | Lot minting and balanced postings | source-verified |
| Effective | Partial | Grade math correct; caller can override inputs (HB-01); sensitivity 0.7 vs 0.5 (HB-07) | source-verified |
| Observable + recoverable | Pass | Alerts and quality read tools | source-verified |
| Settled + durable | Partial | Lot value and NAV bucket are caller-influenceable at harvest | source-verified |
| Repeatable + economical | Pass | Same grades recomputed each cycle; clean-storage reduces taint | source-verified |

## Findings

HB-01 (High), HB-07 (Medium). See `findings-and-fixes.md`.

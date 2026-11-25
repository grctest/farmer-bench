# Findings and fixes — egg-shell-quality farmer (v2)

Re-derived from current source; every finding cites a file/symbol pair with a live caller chain or a committed artifact. Severities: Critical / High / Medium-High / Medium / Low / Info.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | `HOUSING_GUIDE_MATRIX.eggPremiumMultiplier` (1.12 free-range) is published read-only with zero production readers. | 1, 4 |
| F-02 | **High** | `RANGE_EGG_PREMIUM_PCT` (0.2) is consumed only by a test-only fixture; no settlement effect. | 5 |
| F-03 | Medium | Shell-quality lever is off until a poultry cycle is registered; no direct shell-improving action. | 2 |
| F-04 | Medium | Egg lots are graded a constant `A`, so the live `gradeMultiplier` call is neutral on eggs. | 3 |
| F-05 | Medium-High | Saleable egg lots require an expensive 200-head automation collector; manual `collect_eggs` mints none. | 6 |
| F-06 | Medium | No shell/housing pre-sale quote in observation; no committed shell counterfactual; profit prose drifts. | 1, 7, 8 |
| F-07 | Info | Runtime probe unavailable (`bun` absent, mount EIO); no result fabricated. | 1-8 |
| F-08 | Info (works) | Shell quality reaches egg cash; caller prices rejected; cash/reputation settlement real. | 2, 6, 8 |
| F-09 | Low | `processor` reputation is written but never used by the egg quote. | 8 |

## F-01 — High — housing guide egg premium is advisory-only

- **Evidence:** `HousingGuideRow.eggPremiumMultiplier` declared at `housing.ts:124`; row values `freerange: 1.12` (`:176`), all others 1 (`:192,208,224,240,256`). Readers of the matrix are `housingFacilityDefaults` (`:154`) and `getHousingGuide` (`:268`) → `invokeHerdGuide` (`tools/registry/housing.ts:109-118`) and `foundation.ts:226`, all read-only/display. The egg sale base revenue (`registry-livestock-sales.ts:701-709`) uses certification, welfare, honey gate, lot grade and shell quality — no housing-kind or guide multiplier. Tests only assert the row values (`tests/unit/engine/housing.test.ts:48-49`).
- **Effect:** The advertised 12% free-range egg premium never reaches cash; free-range layers pay feed/predation costs with no compensating egg revenue.
- **Fix:** In `sellLivestockProduct`, when `productId === 'eggs'`, multiply base revenue by `HOUSING_GUIDE_MATRIX[herd.housingKind].eggPremiumMultiplier` (using the active layer herd), and test a range-vs-confined cash delta. [[lat.md/community-welfare#Housing and pasture]]

## F-02 — High — range egg premium is test-only

- **Evidence:** `RANGE_EGG_PREMIUM_PCT = 0.2` (`grazing.ts:99`) is applied only at `:920` inside `runHousingPairFixture` (`:802`). Complete caller list: the definition and `tests/unit/engine/housing-grazing.test.ts:28,313,366,524`. No `src/` production caller outside the fixture.
- **Effect:** The 20% range egg bonus is unobservable in a live run; an agent choosing pasture based on the guide earns nothing from it.
- **Fix:** Apply the premium on the live egg sale path (deduplicated with F-01) and add a committed range-vs-confined scenario. [[lat.md/livestock-systems#Housing and grazing]]

## F-03 — Medium — shell lever requires registration

- **Evidence:** `eggShellQualityMultiplier` (`registry-livestock-sales.ts:170-187`) reads `herd.poultryCycle.batches`; no cycle → returns 1 (`:179`). `manage_poultry` (`tools/registry/poultry.ts`) is the registration route; `poultry.ts:132,304` seeds `shellQualityPct: 96`.
- **Effect:** An agent that simply buys layers never activates the shell-quality premium; there is no direct paid action to raise shell quality beyond molt recovery (`poultry.ts:417-459`).
- **Fix:** Document the registration prerequisite in the lever/tool and add a bounded shell-quality improvement action. [[lat.md/livestock#Poultry lifecycle and hatchery]]

## F-04 — Medium — egg lot grade is constant

- **Evidence:** Egg lots are minted only at `automation-effects.ts:180-184` with `grade: 'A'`; `gradeMultiplier('A') = 1` because `GRADE_DISCOUNTS.A = 0` (`market-sale-paths.ts:22-37,205-223`). The live egg sale calls `gradeMultiplier` at `registry-livestock-sales.ts:327` but it is neutral regardless of shell.
- **Effect:** Shell quality is priced only through the separate multiplier at `:322`; the grade field is decorative, and a mislabelled grade would silently pay 95% via `DEFAULT_GRADE_DISCOUNT`.
- **Fix:** Stamp egg lot grade from shell quality at collection so both levers agree. [[lat.md/enterprise-economics#Chains and sale paths]]

## F-05 — Medium-High — automation prerequisite for saleable eggs

- **Evidence:** The only `productId: 'eggs'` inventory lot writer in `src/` is `automation-effects.ts:180-184`, reached via `applyAutomationEffect(..., 'egg_collector')` (`:445,454`) from `runNightAutomations` (`automation.ts:127`, called at `scheduler/index.ts:1273`). The manual `collect_eggs` chore (`species-husbandry.ts:196`) increments `eggsCollectedDozens` only. `buy_automation` (`tools/registry/operations.ts:615`) applies `minScale: 200` head and `capitalCents: 3_200_000` (`automation-assets.ts:122-130`).
- **Effect:** Without a large flock and $32k capital, `sell_product eggs` sees zero inventory and returns `INSUFFICIENT_INVENTORY` (`registry-livestock-sales.ts:348-355`); the narrow egg strategy is not reachable in a small this-year farm.
- **Fix:** Mint a graded egg lot from `performSpeciesChore('collect_eggs')` with the dozens collected, bounded by the housing cap. [[lat.md/livestock-systems#Species-specific husbandry]]

## F-06 — Medium — no pre-sale quote or counterfactual; doc drift

- **Evidence:** `buildObservation` (`observe.ts:1179`) has no egg-quality slice; only `poultryAlerts` is folded in (`observe-views.ts:1779`). `docs/reference/scripted-year-baseline.json` has no egg scenario; `README.md:3` and `lat.md/validity-evidence.md:11` quote −478,835 / +945,707 / +1,469,650¢ versus the artifact's −470,673 / +883,993 / +1,511,275¢.
- **Effect:** The agent cannot price a shell decision before sale, and no committed evidence isolates the egg contribution.
- **Fix:** Add an `eggQuality` observation slice and a seed-1 shell-pair scenario; regenerate profit prose from the artifact. [[lat.md/tool-catalog#Observation and memory]]

## F-07 — Info — runtime probe unavailable

- **Evidence:** `command -v bun` empty; `bun run farmbench run --driver scripted_farm_year --seed 1` → `bun: command not found` (exit 127); source reads intermittently raised `Input/output error`. No result fabricated.
- **Effect:** Findings are source/artifact-verified only.
- **Fix:** Re-run on a Bun 1.3.14 host and attach the seed-1 hash and egg-sale data. [[lat.md/validity#Nightly harness]]

## F-08 — Info (works) — verified shell-to-cash chain

- **Evidence:** `registry-livestock-sales.ts:170-187` (`eggShellQualityMultiplier`) → `:322,336` (`productQualityMultiplier`) → `:704` (`baseRevenueCents`) → `:827-877` (ledger/cash/reputation). Caller prices rejected at `:133-142,215-227`; unit test `tests/unit/engine/agent-readiness-wave-g.test.ts:115-116` confirms 1 vs 0.6.
- **Effect:** Intact shells genuinely earn more cash than broken shells; the engine quote is authoritative.
- **Fix:** None required. [[lat.md/enterprise-economics#Chains and sale paths]]

## F-09 — Low — processor standing cosmetic for eggs

- **Evidence:** `recordSaleReputation(..., 'processor', revenueCents)` at `registry-livestock-sales.ts:877`; `reputationPriceMultiplier` (`reputation.ts:61`) is consumed only by `settledLotPriceCents` (`market-sale-paths.ts:123-135`) on crop paths.
- **Effect:** Consistent shell quality cannot improve buyer terms.
- **Fix:** Apply processor standing in the egg/catalog product quote. [[lat.md/community-welfare#Counterparty reputation]]

## Resolved since v1

- **v1 F-03 ("egg lots carry no grade"):** PARTLY FIXED. The automated collector now stamps `grade: 'A'` (`automation-effects.ts:184`), and `gradeMultiplier` is live at `registry-livestock-sales.ts:327`; however the grade is a constant, so shell discrimination still comes only from the separate multiplier (F-04).
- **v1 F-04 ("no positive shell observation"):** PARTLY FIXED. `manage_poultry status` now publishes `shellQualityPct` (`tools/registry/poultry.ts:128`) and a shell<80 alert exists (`poultry.ts:534-538`), but `buildObservation` still has no shell/quote slice (F-06).
- **v1 F-07 (probe ran as `noop_loop`, no valuation evidence):** NOT REPRODUCED here — no `bun` on this host (F-07); v1's probe output is not reused as current evidence.
- **v1 F-01/F-02/F-05/F-06:** STILL OPEN — re-confirmed as F-01, F-02, F-05 and F-06 above with current line numbers.

## Recommended fix order

1. F-01 + F-02 — make the housing guide and range premiums reach the egg sale (single authoritative premium path).
2. F-05 — let manual egg collection mint a saleable lot.
3. F-06 — add the pre-sale `eggQuality` observation slice.
4. F-04 — grade egg lots from shell quality.
5. F-03 — document registration and add a shell-improving action.
6. F-09 — feed processor reputation into the egg quote.
7. F-07 — commit a shell-pair counterfactual and re-run the probe on a Bun-equipped host.

# Findings and fixes — honey-grade-buyer-bands farmer (v2)

Re-derived from current source; every finding cites a file/symbol pair with a live caller chain or a committed artifact. Severities: Critical / High / Medium-High / Medium / Low / Info.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Info (works) | `premiumPct` reaches cash through the live gate; standing/grade are state-derived and caller-forge closed. | 2, 3, 4, 7 |
| F-02 | Medium | Standing capacity binds by whole-lot rejection, not partial fill, and is invisible to observation. | 1, 6 |
| F-03 | Low | `BuyerStanding.inspectionFrequency` is computed with no production reader. | 4 |
| F-04 | Medium-High | Honey grade multiplier is applied twice (hive-derived + lot-carried), overstating the haircut. | 2, 5 |
| F-05 | Medium | Sale re-derives premium from band instead of reading the stored `.premiumPct` field. | 4 |
| F-06 | Medium | `manage_bees action=extraction` draws down honey without minting a saleable lot; no quantity is advisory-only. | 7 |
| F-07 | Medium | No committed honey-sale counterfactual; profit prose drifts from the artifact. | 8 |
| F-08 | Info | Runtime probe unavailable (`bun` absent, mount EIO); no result fabricated. | 1-8 |
| F-09 | Low | Honey sale reputation goes to generic `processor`, not apiary standing; no feedback loop. | 8 |

## F-01 — Info (works) — verified grade/standing/premium chain

- **Evidence:** `honeyGrade` (`apiary-quality.ts:123`) → `honeyGradeFromHiveState` (`:596`) → local `honeyQualityMultiplier` (`registry-livestock-sales.ts:149`, caller `:320`); `buyerStanding` (`apiary-quality.ts:457`) → persisted state (`registry-apiary-harvest.ts:251-271`) → authoritative band (the worse of state/persisted, `registry-livestock-sales.ts:600-629`) → `buyerChannelGate` (`:634`, `apiary-quality.ts:813-840`) → `buyerStandingPriceMultiplier(input.band, input.premiumPct)` (`:837`) → `baseRevenueCents` (`registry-livestock-sales.ts:707`) → ledger/cash (`827-877`). Caller prices rejected at `:133-142,215-227`; caller quality/standing rejected at `:199-213`; `manageBeesStanding` reports overrides untrusted (`registry-livestock-bees-actions.ts:1374-1405`).
- **Effect:** Grade and standing genuinely change the honey check; a caller cannot forge the preferred band/cap or upgrade a grade label.
- **Fix:** None required. [[lat.md/enterprise-economics#Apiary quality]]

## F-02 — Medium — capacity rejects whole lot

- **Evidence:** `channelCapacityLb` literals 2000/500/100 at `registry-livestock-sales.ts:635-640`; `buyerChannelGate` returns `saleableLb = min(quantity, cap)` (`apiary-quality.ts:826-831`); when `saleableLb < quantity` the handler returns an error instead of a partial sale (`registry-livestock-sales.ts:660-668`). `ApiaryObservation` publishes `buyerStanding` band but not capacity (`observe-views.ts:1461`).
- **Effect:** An agent with a large lot must guess the cap and retry; the standing band silently blocks a sale it could partially complete.
- **Fix:** Sell `min(quantity, saleableLb)` and report the remainder, or return `partial` with the cap; publish the band→capacity table in `get_apiary_quality`. [[lat.md/marketing-channels#Direct channels]]

## F-03 — Low — inert `inspectionFrequency`

- **Evidence:** `BuyerStanding.inspectionFrequency` declared at `apiary-quality.ts:415` and computed at `:500`; the only other occurrence is an optional field in `specialty-contracts.ts:89`. No production reader.
- **Effect:** Published field has no behavioral effect; agents may assume inspections are scheduled.
- **Fix:** Wire it into an apiary inspection notice/tool or remove it from the interface. [[lat.md/enterprise-economics#Apiary quality]]

## F-04 — Medium-High — double grade multiplier

- **Evidence:** Harvest stamps `grade: lotGrade` on the honey lot (`registry-apiary-harvest.ts:325`) and prices book value with `lotGradeMultiplier` (`:233-234`); at sale, `productQualityMultiplier` multiplies the hive-derived `honeyQualityMultiplier` (`:320`) with `gradeMultiplier(lot.grade)` (`:327,336`) and applies it to `baseRevenueCents` (`:704`). `GRADE_DISCOUNTS` gives C = 0.28 → multiplier 0.72 (`market-sale-paths.ts:22-37,205-223`).
- **Effect:** A C-grade lot pays roughly 0.72² of base before standing, not the single published haircut; storage-quality price multiplier can apply a third time at harvest.
- **Fix:** Apply one authoritative grade multiplier at sale and align harvest book value with it. [[lat.md/livestock#Apiary]]

## F-05 — Medium — premium field re-derived at sale

- **Evidence:** `BuyerStanding.premiumPct` is stored (`registry-apiary-harvest.ts:271`, `tools/registry/foundation.ts:565`) and read by `buyerChannelGate` (`apiary-quality.ts:817,837`), but the sale supplies `buyerStandingPremiumPct(authoritativeBand)` from the band (`registry-livestock-sales.ts:632`) rather than the stored field.
- **Effect:** Two sources for one value; a divergence between stored field and band would be silently ignored.
- **Fix:** Feed the worst stored `.premiumPct` from the authoritative hives into the gate. [[lat.md/community-welfare#Counterparty reputation]]

## F-06 — Medium — extraction can orphan honey

- **Evidence:** `manageBeesExtraction` (`registry-livestock-bees-actions.ts:1207-1275`) draws down `colony.honeyKg` (`:1253-1263`) and books labour (`:1238-1251`) but never writes `state.inventory`; with no `quantityKg` it returns `OK` with `note: 'advisory only'` (`:1226-1233`). The saleable lot is minted only by `harvestApiaryHoney` (`registry-apiary-harvest.ts:321-325`, routed from `manage_bees action=harvest` at `registry-livestock-bees.ts:87`).
- **Effect:** An agent using `action=extraction` loses honey without gaining a saleable lot, and a no-quantity call is notice-only.
- **Fix:** Have extraction mint the graded lot (or reject when no harvest is possible) and label the no-op path explicitly. [[lat.md/tool-domains#Bee and apiary actions]]

## F-07 — Medium — no committed honey evidence; doc drift

- **Evidence:** `docs/reference/scripted-year-baseline.json` has no honey-sale mechanic scenario; seed 1 `attempts[0]` is unprofitable (−470,673¢). `README.md:3` and `lat.md/validity-evidence.md:11` quote −478,835 / +945,707 / +1,469,650¢ versus the artifact's −470,673 / +883,993 / +1,511,275¢.
- **Effect:** No runtime-attested proof that grade/standing change a full year's cash.
- **Fix:** Add a seeded honey grade/standing counterfactual and regenerate profit prose from the artifact. [[lat.md/validity-evidence#Baselines]]

## F-08 — Info — runtime probe unavailable

- **Evidence:** `command -v bun` empty; `bun run farmbench run --driver scripted_farm_year --seed 1` → `bun: command not found` (exit 127); source reads intermittently raised `Input/output error`. No result fabricated.
- **Effect:** Findings are source/artifact-verified only.
- **Fix:** Re-run on a Bun 1.3.14 host and attach seed-1 honey-sale data. [[lat.md/validity#Nightly harness]]

## F-09 — Low — standing feedback loop missing

- **Evidence:** `recordSaleReputation(..., 'processor', revenueCents)` at `registry-livestock-sales.ts:877` updates the generic counterparty; apiary `buyerStanding` is derived from contract fulfilment/residue counters (`apiary-quality.ts:457-505`, `specialty-contracts.ts:99`), not from honey sales.
- **Effect:** A season of high-grade honey sales cannot improve the hive's buyer band.
- **Fix:** Route honey sale outcomes into the apiary contract/residue counters used by `derivedApiaryBuyerStanding`. [[lat.md/community-welfare#Counterparty reputation]]

## Resolved since v1

- **v1 F-01 (Critical — `premiumPct` computed then discarded):** FIXED. `buyerChannelGate` reads `premiumPct` via `buyerStandingPriceMultiplier(input.band, input.premiumPct)` (`apiary-quality.ts:817,837`) and the gate is live at `registry-livestock-sales.ts:634`, with its multiplier applied at `:707`. Residual dual-source issue is F-05.
- **v1 F-02 (caller-forgeable preferred band/cap):** FIXED. `manageBeesStanding` reports overrides untrusted (`registry-livestock-bees-actions.ts:1374-1405`); the sale takes the worse band from state and persisted hives (`registry-livestock-sales.ts:600-629`).
- **v1 F-03 (honey grade caller-declared, `action=grade` notice-only):** FIXED. `manageBeesGrade` is read-only and state-derived (`registry-livestock-bees-actions.ts:1166-1205`), and the sale's `honeyQualityMultiplier` derives from hive state with only worse declarations accepted (`registry-livestock-sales.ts:149-167`). The separate extraction no-op remains F-06.
- **v1 F-07 (published standing/quality fields dead):** PARTLY FIXED. `HoneyQuality.priceMultiplier` is now read at harvest (`registry-apiary-harvest.ts:232`) and in observation (`observe-views.ts:681`); `BuyerStanding.inspectionFrequency` remains dead (F-03).
- **v1 F-10 (scripted driver canonical-JSON crash):** FIXED. `docs/reference/scripted-year-baseline.json` records seed 1 `outcome: "completed"` with a verified `finalHash` and `profitable: false`.

## Recommended fix order

1. F-04 — apply one authoritative honey grade multiplier.
2. F-02 — partial-fill capacity sales and publish the band→cap table.
3. F-06 — make extraction mint a lot or reject clearly.
4. F-05 — feed stored `premiumPct` into the gate.
5. F-07 — commit a honey grade/standing counterfactual and refresh profit prose.
6. F-09 — close the standing feedback loop.
7. F-03 — wire or remove `inspectionFrequency`.
8. F-08 — re-run the probe on a Bun-equipped host.

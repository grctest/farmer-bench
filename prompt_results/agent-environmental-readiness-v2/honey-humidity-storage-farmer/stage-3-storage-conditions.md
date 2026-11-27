# Stage 3 — Storage conditions (honey-humidity-storage)

**Intent.** Warm/humid storage downgrades grade; cool storage crystallizes (`lat.md/livestock.md#Apiary#Winter ration and honey storage`).

**Source-verified chain.** `apiary-quality.ts#dryStorageSuitability:206` applies loss for `tempC>30` (0.5 °C over, cap 10), `humidityPct>65` (0.4 pp over, cap 15) and `moisturePct>18.6` (5 pp over, cap 20), scaled by `days^0.5`, capped 60; projected grade from `honeyGrade` with `crystallized: tempC<10 && days>90` (`:242-254`). `#apiaryStorageQuality:299` takes the worse of storage-projected and raw grades and returns `priceMultiplier` (`:329-351`). `#honeyStorageTempC:264` (shaded 0.6 transfer) and `#advanceHoneyStorage:270` roll conditions forward. `manageBeesStorage` (`registry-livestock-bees-storage.ts:17`) persists the assessed grade to all colonies and revalues honey lots (`:57-78`).

**Runtime probe:** humid 19 %/32 °C/80 %/180 d → `processing`, 60 % loss; cool 17.5 %/12 °C/55 %/180 d → `A`, 0 % loss. Both effects are live and consequential to price.

**Finding (Medium).** `manageBeesStorage` defaults `tempC=20, humidityPct=55, days=180` (`:33-39`) and writes them to every colony, overwriting weather-derived storage state and setting `storageDays` to a literal. A single tool call can therefore discard a season of accumulated humidity/temperature truth or fast-forward aging. **Fix:** default from `state.apiary[i]` values, ignore caller `days` (or bound it to `entry.storageDays+1`), and let weather remain the authority.

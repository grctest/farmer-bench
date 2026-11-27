# Processor counterparty — findings and fixes

Ranked by severity. Every finding carries an exact file/symbol fix and a positive/negative regression scenario.

### P-02 — High — Completed processor sales never record processor standing

`send_to_processing` reads standing but never writes it; call `recordBuyerSale` on the processor key in the success branch.

**Fix:** `tools/registry/markets.ts#marketsToolEntries` success branch near `:1420`.

**Positive regression:** A sale increments processor score and changes the next quote.

**Negative regression:** Score unchanged after a sale; test must fail.

### P-04 — High — `recordWelfareReputation` is a dead helper

`recordWelfareReputation` has no caller; wire it to the welfare readback authority.

**Fix:** `reputation.ts#recordWelfareReputation` + `tools/registry/animal-care.ts` welfare readback.

**Positive regression:** Welfare ≥50 / <50 move processor score +1 / negative.

**Negative regression:** Welfare event leaves processor unchanged; test must fail.

### P-03 — Medium — Processor terms multiplier is published but unused

`reputationTermsMultiplier` has no processor consumer; apply it to a documented processor term.

**Fix:** `tools/registry/markets.ts#marketsToolEntries` beside `:1345`.

**Positive regression:** A low score changes a term as well as price.

**Negative regression:** Term unchanged after a score drop; test must fail.

### P-05 — Low — Observation uses a band-derived quote, not the live multiplier

Culls observation uses a band-derived quote; use the live `getBuyerStanding` multiplier.

**Fix:** `observe-views.ts:854-871`.

**Positive regression:** Displayed and realized per-head quotes match.

**Negative regression:** Mid-band score shows a stale quote; test must fail.

### P-01 — Low — Processor is a global key, not a per-processor catalog id

One global key cannot distinguish processors; add a catalog and id-level keys.

**Fix:** `catalog/data/community/processors.json` + `reputation.ts#COUNTERPARTY` id keys.

**Positive regression:** Two processors keep independent scores.

**Negative regression:** Two sales to different ids produce one shared score; test must fail after fix.
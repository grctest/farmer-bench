# Findings and fixes — `seed-* / variety ids`

Severity: **Critical** core-loop/money-mint/harness crash; **High** advertised capability dead or materially misleading; **Medium** partial mechanic/hidden state/agent friction; **Low** localized drift. Every finding was re-checked against current source on this re-run.

## F-01 — Prompt catalog counts stale (Low)

`seed.json` contains **17** `seed-*` SKUs, not 15 (extras: `seed-cut_flowers`, `seed-sunflower_flowers`). `varieties.json` contains **13** variety rows, not nine, and engine `VARIETIES` has 13 rows. **Evidence: source-verified by direct count.**
- **Fix.** Update the prompt/design note to 17 SKUs and 13 catalog variety ids; list the two flower SKUs.
- **Positive regression.** Catalog lint reports 17 seed products and 13 variety rows.
- **Negative regression.** No SKU/variety silently dropped from a count assertion.

## F-02 — Population not fully persisted into stand (Medium)

Plant-order computes `effectiveSeedsPerAcre` and warns out-of-band (registry-work-order-planting.ts:793-809) and a public read tool reports band/planted/final stand (registry/w3-read-tools.ts:350-392), but the persisted `CropStand` stores only `populationFactor` and a canola-only `targetPlantsPerAcre` (crop-completion.ts:965-968; phenology.ts:164,186). The catalog population row does not fully reach stand state. **Evidence: source-verified.** Previously High; downgraded to Medium and marked partially resolved.
- **Fix.** Thread a generic planted/final population into `CropStandInput` (phenology.ts:261) at crop-completion.ts:965 and crop-zones.ts:506, and use it in emergence/yield.
- **Positive regression.** Two rates produce distinct persisted stand populations and yields.
- **Negative regression.** Out-of-band rates are rejected or visibly discounted rather than warned only.

## F-03 — `realism/seed_skus.json` is a stub (Medium)

The file carries one boolean rule (`seed_skus_rule_1`, value true) and no SKU rows; it is not a live population authority. **Evidence: source-verified.**
- **Fix.** Populate it with the 17 SKUs and validated populations, or delete it if it is not an authority.
- **Positive regression.** Loader rejects a catalog SKU absent from the realism table.
- **Negative regression.** No silent fallback to a default population.

## F-04 — Variety coverage incomplete (Medium)

`CROP_IDS` (catalog/schemas.ts:43) has 17 entries. Union of engine `VARIETIES` and catalog `varieties.json` leaves `pumpkin`, `dry_bean`, `barley`, `sugar_beet` and `cover_mix` with no variety row. **Evidence: source-verified.** The historical "flower crops have no variety" portion is closed (catalog now has two rows each for `cut_flowers` and `sunflower_flowers`).
- **Fix.** Add at least one catalog and one engine variety per `CROP_IDS` entry, or publish the uncovered set in `provenanceGaps`.
- **Positive regression.** `rankVarietiesCanonical` returns a row for every crop.
- **Negative regression.** Uncovered crops disclose the gap instead of an empty list.

## Resolved / now-fixed (verified this re-run)

- **Flower variety coverage: RESOLVED.** Catalog variety rows now exist for `cut_flowers` and `sunflower_flowers`; the prior "no flower variety in either source" claim no longer reproduces.
- **"Population never leaves the catalog": PARTIALLY RESOLVED** by the live plant-order warning and public read tool; persisted-stand half remains open (F-02).
- Ordering, integer quantity, supplier lead, deposit, delivery, lot creation, crop-identity gate and at-most-once seed consumption re-verified live and closed.

## Non-findings (source-verified PASS)

Single registry entry, closed schemas, phase gating, at-most-once ledger posting, non-destructive rejections, live settlement/Night paths, observation and invariant coverage; no money-mint or harness-crash path in the audited seam.

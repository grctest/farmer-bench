# Stage 6 — Profit

A fixed-seed 365-day year must reward drainage and fast flood response.

**Design intent:** `lat.md/design-decisions.md#Comparability contracts` requires paired careful/control evidence.

**What exists (committed-artifact):** `docs/reference/scripted-year-baseline.json` publishes `flood-waterlogging-farmer` (seed 3, metric nav, `deltaCents` 142479, `pass: true`), resolving the old "no flood-response proof" finding at artifact level.

**What is broken (source-verified + committed-artifact, Medium):** the spec is `soilLens('flood-waterlogging-farmer', 'soil.N/P/K + organic matter', FERTILE, DEPLETED, ['drained','waterlogged'])` (`lifecycle-drivers-environmental.ts:716-722`): a generic soil-state difference with only arm labels implying drainage, identical hashes/delta to six other lenses; all reference seeds are unprofitable (F-4).

**Fix:** publish a no-drainage/late-response vs tiled/immediate-playbook driver that holds soil constant, posts real playbook costs, and uses a profitable seed.

**Verdict:** artifact proof exists but is not flood-response specific; profit consequence unproven.

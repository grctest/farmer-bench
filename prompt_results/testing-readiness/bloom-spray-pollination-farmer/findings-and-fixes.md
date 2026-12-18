# Findings and fixes - bloom-spray pollination farmer

Ranked by severity. Evidence labels: `source-verified (file:line)`, `runtime-probed`,
`committed-artifact`, `historical`. No Critical or High findings.

## P29-F1 - Medium - Bloom breach counts any spray product, not just pollinator-toxic ones

- Evidence class: `source-verified (src/farmbench/engine/apiary-gates.ts:159-177)` +
  `source-verified (src/farmbench/engine/apiary-quality.ts:1061-1071)` + `runtime-probed`.
- Where: `src/farmbench/engine/apiary-gates.ts#contractBloomSpray`.
- What: the gate accepts any `spray_field` work order on the contracted field inside the
  window. `beekeeperFallout` and its docs describe an *insecticide* pass at bloom as the
  harm ("an insecticide pass at full bloom with hives adjacent kills foragers"). A
  herbicide, fungicide or fertilizer spray booked during bloom is therefore recorded as a
  bloom-spray breach, docks the delivered pollination fee by 25%, adds a 12-point standing
  hit and a `BEEKEEPER_FALLOUT` notice.
- Why it matters: the pollination contract's economic penalty is applied to an operation
  that is not a pollinator hazard; an agent doing a legitimate bloom-time fungicide pass is
  punished, and the persisted contract evidence (`bloomSpray: true`) is then false.
- Exact fix: in `contractBloomSpray`, resolve the order's `effectData.productId` to its
  mode of action (the `PRODUCT_MODE` mapping in `src/farmbench/engine/sprayer-hygiene.ts`)
  and return the order only when the mode is `insecticide`. Keep the existing window and
  status checks unchanged. Add a parameter or a small predicate
  `isPollinatorToxicSpray(productId)` so the rule is testable without touching the gate.
- Regression scenario: positive - an insecticide `spray_field` order applied inside the
  window still returns `{bloomSpray:true}` and the 25% dock; negative - a herbicide order
  applied inside the same window returns `{bloomSpray:false}` and no dock/notice.

## P29-F2 - Medium - An active, never-applied spray order counts as an applied pass from its creation tick

- Evidence class: `source-verified (src/farmbench/engine/apiary-gates.ts:170)` +
  `runtime-probed`.
- Where: `src/farmbench/engine/apiary-gates.ts#contractBloomSpray`, line 170:
  `const appliedTick = candidate.lastProgressTick ?? candidate.createdTick;`
- What: for a `status: 'active'` order with no `lastProgressTick`, the fallback uses
  `createdTick`, so a spray that was only *booked* (never delivered) is treated as applied.
  `lat.md/livestock.md#Apiary#Shared apiary gates` states the opposite intent: "so an
  undelivered pass is not counted". Runtime probe with a fabricated state:
  active order `createdTick: 400` (day 101), window 90-110 -> `{"bloomSpray":true,"sprayOrderId":"WO-1"}`.
- Why it matters: a false bloom breach changes the payable fee, standing and notices for a
  pass the agent never applied; it also makes `active` and `complete` orders
  indistinguishable for the first phase.
- Exact fix:
  ```ts
  const appliedTick =
    candidate.status === 'complete'
      ? (candidate.lastProgressTick ?? candidate.createdTick)
      : candidate.lastProgressTick;
  if (appliedTick === undefined) return false;
  ```
- Regression scenario: positive - an `active` order created in the window with no progress
  returns `{bloomSpray:false}`; negative guard - the same order after a `lastProgressTick`
  inside the window returns `{bloomSpray:true}`, and a `complete` order keeps its
  `createdTick` fallback when progress was never stamped.

## P29-F3 - Low - Sale-side honey grade can lag the storage settlement by one phase

- Evidence class: `source-verified (src/farmbench/tools/livestock/registry-livestock-sales.ts:233-250,676)` +
  `source-verified (src/farmbench/engine/apiary-quality.ts:743-766)`.
- Where: `src/farmbench/tools/livestock/registry-livestock-sales.ts#honeyStateGrade` via
  `honeyGradeFromHiveState`.
- What: `honeyStateGrade` reads moisture/purity/taint/health and `entry.honeyGrade`, but not
  `entry.storageTempC/storageHumidityPct/storageDays`; the storage-derived grade reaches it
  only after the Night pass writes `honeyGrade: stored.grade` (`bees.ts:1546`). A sale in the
  same phase as a humidity change prices the pre-Night grade.
- Why it matters: small settlement lag; the lot grade recorded at harvest still caps the
  price, so it cannot produce a premium above the engine grade.
- Exact fix: in `honeyStateGrade`, fold `apiaryStorageQuality({...entry climate...}).grade`
  and `entry.storageLossPct` into the worst-grade reduction, exactly as the harvest path
  does, so the sale reads the same storage authority as the Night pass.

## P29-O1 - Info - Booking-only contracts do not reprice on bloom breach

- Evidence class: `source-verified (src/farmbench/engine/bees.ts:1800-1818)`.
- Where: `src/farmbench/engine/bees.ts#createApiarySystem` settlement.
- What: when `fulfilledColonies === 0`, `settlementCents` ignores `feeFactor`, so a bloom
  breach changes standing/notices but not the payable (already the documented 25% booking
  share). This matches `lat.md/livestock.md#Apiary#Pollination booking-fee fallback`; it is
  recorded as an observation, not a defect. No fix required unless the contract policy is
  meant to forfeit the booking share on breach.

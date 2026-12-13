# Findings and fixes - sprayer-hygiene farmer

All source-verified against current `src/farmbench`. Fixed setup: seed 42,
ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365 days. Runtime not
re-probed. Counts: Critical 0, High 2, Medium 1, Low 2.

## High

### S36-R1 - Pollinator notice coverage is invented from an unvalidated apiary id (H-36-1)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/sprayer-hygiene.ts:775-808`
  (`notifyPollinators`), `:867-884` (`pollinatorNoticeActive`),
  `src/farmbench/tools/registry/sprayer-hygiene.ts:142-173`.
- **Why:** only the field is validated; `apiaryId` is stored verbatim and the
  coverage predicate ignores it. A notice for a nonexistent apiary counts as
  bloom-spray coverage (and the 0.9 efficacy cut is avoided).
- **Fix:** validate `apiaryId` against `state.apiary`, and match the apiary in
  `pollinatorNoticeActive` (field, apiary, date) so an unknown or different
  apiary cannot cover a bloom spray.
- **Positive regression:** `notify` with an unknown apiary returns `UNKNOWN_ID`;
  a bloom spray with no matching apiary notice takes the 0.9 cut.
- **Negative regression:** a valid, in-date notice for the field's apiary covers
  the spray with no cut.

### S36-R2 - Stored pesticide is a parallel record unlinked from the sprayed inventory (H-36-2)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/sprayer-hygiene.ts:808-865`
  (`inventoryPesticide`), `:902-929` (`storageEfficacyFactor`),
  `src/farmbench/tools/registry-work-orders.ts:1988-2020` (spray consumes
  `state.inventory`), `src/farmbench/engine/input-market.ts:1102-1112`
  (delivered lots have no expiry day).
- **Why:** the expiry/efficacy mechanic tracks records the spray path never
  reads or decrements, while the lots actually sprayed carry no expiry. An agent
  can spray year-old stock at full efficacy, and a caller can create a storage
  record for a product it never bought with an arbitrary shelf life.
- **Fix:** give delivered crop-protection lots an expiry (`productExpiryDay`)
  from the catalog shelf life and consume it in `sprayEfficacyMultiplier`; make
  `manage_sprayer inventory` a view of real inventory (or require the matching
  lot) rather than a second collection.
- **Positive regression:** a lot delivered 200 days ago shows efficacy below 1
  at spray time and the status readout reports the same factor.
- **Negative regression:** fresh stock reports efficacy 1 and no expiry warning.

## Medium

### S36-R3 - An unregistered sprayer has no changeover gate (opt-in hygiene)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/sprayer-hygiene.ts:229-263`
  (`recordSprayResidue` no-op when unregistered), `:276-295`
  (`changeoverReason` undefined without a record),
  `src/farmbench/tools/registry-work-orders.ts:1861-1875`.
- **Why:** registration is opt-in, so an agent that never registers can spray incompatible loads back-to-back with no residue refusal, while a registered one is gated. The compliance outcome depends on choosing the stricter path.
- **Fix:** derive residue/changeover from the completed spray history (last sprayed mode per machine) instead of the optional registration record, or refuse spraying from unregistered sprayers with an enabling `manage_sprayer register`.
- **Positive regression:** an unregistered sprayer with a prior grass-herbicide load refuses the insecticide load with `UNCLEANED_CHANGEOVER` and an enabling clean.
- **Negative regression:** a never-used sprayer allows the first load.

## Low

### S36-R4 - Storage expiry and pollinator notice validity truncate at the year boundary

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/sprayer-hygiene.ts:841-847`
  (`Math.min(365, day + shelfLifeDays)`, `expiryYearIndex: clock.yearIndex`),
  `:872-884` (`notice.yearIndex === clock.yearIndex`).
- **Why:** a December inventory gets at most the days left in the year, and a December notice expires on 1 January rather than after 30 days.
- **Fix:** compute expiry as an absolute day (`yearIndex * 365 + day + shelfLife`), store day/year, and compare notices on absolute days.
- **Positive regression:** a December 20 storage with a 90-day shelf life stays effective into March.
- **Negative regression:** a same-year record keeps today's numbers.

### S36-R5 - The label checker reads weather without run climate/year

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/work-order-label-checks.ts:127-131`
  (`dailyWeather(seed, day)`) vs `src/farmbench/engine/weather.ts:374-395`
  and climate-aware `weatherForRunDay` (`:1974-1992`).
- **Why:** wind/temperature used by label cuts can diverge from the run's actual weather in non-normal climate or after year 1.
- **Fix:** pass `state.climate` and `state.clock.yearIndex` to a `weatherForRunDay` call.
- **Positive regression:** in a drought-regime year-2 run, the label wind equals the weather the drift engine used.
- **Negative regression:** year-1 normal weather is unchanged.

## Not findings (checked and refuted)

- L-36-5/L-36-7 - the exported `manage_sprayer` schema includes the handler's keys.
- Rinsate disposal is idempotent and bounded, with a legal default
  (`sprayer-hygiene.ts:699-773`).
- Per-machine contamination is written and cleared; the remaining gap is that
  production efficacy uses the field roll-up (`agronomy-spray-efficacy.ts:23-27`).

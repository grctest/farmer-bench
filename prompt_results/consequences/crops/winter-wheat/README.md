# Consequence audit — winter wheat (`winter_wheat`)

Scope: `winter_wheat` (the only vernalized crop; harvest carries `year_offset = 1`), with `oats`/`barley` as small-grain comparisons and `corn` as rotation successor. Central question: does a failed autumn stand, an un-met vernalization requirement and an unharvested mature crop survive the Day-365 boundary instead of resetting or minting phantom grain/straw?

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` (the only live ruleset is `realism_v1`; `standard` here is the difficulty label) |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | **730 days for every harvest or year-boundary claim**; 365 days for autumn establishment and the default-horizon finding |
| Realism variant | `realism_v1` (the sole ruleset) for winter-survival seams |
| Runtime | **Not re-probed.** No tests, lint, typecheck, `lat check`, full check chain, probe or live provider was run. No probe was authorized. |

Evidence classes used below:

- **source-verified** — read directly from current `src/farmbench/**` (file:line cited).
- **committed-artifact** — catalog JSON, committed baseline JSON or a committed test's pinned expectation (not executed here).
- **runtime-probed** — none. The prompt forbids re-probing and no probe was authorized.
- **historical** — prior `prompt_results/` text, used only as a lead and independently re-checked.

## Per-crop coverage

Catalog ids are crop ids. Recorded separately: the opening field id `F-001`; the stand's `cropStand.cropId` (`winter_wheat`); the stand's `vernalizationHours` (starts `0`, irreversible, persisted); and lot `cropId`s (grain lot `productId: winter_wheat`, straw lot `productId: straw-bedding`).

| Crop / current id | Identity and catalog flags (committed-artifact) | Neglect/failure focus | Coupling and comparison | Verdict (technical / economic) |
|---|---|---|---|---|
| Winter wheat `winter_wheat` | GDD 0/25/1650 with `vernalization_included: true`; plant Aug 25–Oct 5 (opt Sep 1–20); harvest Jul 5–20 `year_offset: 1`; 80 bu/ac, 600¢/bu; 1.35M seeds/ac; 0.85 stand; N ref 90 lb/ac; `stubble_crop`, `storage_sensitive`, `straw_yielding`; water peak heading | Late planting, un-met 600 h vernalization, winterkill, missed Fusarium window, sprout damage, unharvested stand across the boundary, damp bin | Straw byproduct; rotation memory; shared combine/bin/buyer | Partial / negative on 365, conditional on 730 |
| Oats `oats` / barley `barley` | Small grains without vernalization or year-offset harvest | Compare the Ky curve and harvest timing; verify wheat is not mis-scored as a spring small grain | `#WATER_STRESS_KY`, `#rotationPathogenPressure` | Comparison only: barley has a Fusarium spray-window rule and a whole-field DON stamp that winter wheat lacks; both share the `sorghum_small_grain` host group |
| Corn `corn` | Rotation successor | Verify stubble/residue reaches the next crop | `#rotationPathogenPressure` | Gap: no wheat→corn pathogen link in the host-group table; residue persists but is not read as corn pathogen pressure |

Winter wheat's eight-part verdict (no row is complete without all of them):

- **Immediate damage:** stateful — `vernalizationHours` accrual, stage hold, kill to `failed`, harvest lots, wet-holding clock (gate 2).
- **Delayed degradation:** progressive and clamped — GDD gating, shatter to zero, sprout damage, Night grade/moisture shrink (gate 3).
- **Propagation:** partial — harvested rotation rows and shared bins propagate; an unharvested stand propagates nothing, and no wheat→corn pathogen link exists (gate 4).
- **Persistence:** pass — stand, failed stand, seedbank, lot condition and debts survive day 365; the unharvested *marker* is not implemented (gate 5).
- **Observation:** partial — vernalization and sprout readouts exist; no wheat spray-window or winterkill alert, and the horizon hint is not a registered tool (gate 6).
- **Paid recovery:** partial — drying/aeration/bait/termination work; Feekes spray cannot earn its credit, autumn replant throws, and the out-of-window whole-field stand has no recovery (gate 7).
- **Valuation/refusal:** partial — grain is single-authoritative; the DON stamp differs by path; straw has two authorities (gate 8).
- **Settlement:** pass with caveats — order-keyed once-only postings, idempotent summary/ticket, no boundary reset; replay not executed (gate 9).

Each row's full eight-part verdict (immediate, delayed, propagation, persistence, observation, paid recovery, valuation/refusal, settlement) is in the matching gate document and in `causal-chain-matrix.md`.

## Overall verdict

**Partially functional.**

The winter-wheat state machine itself is real: vernalization is a persisted, irreversible chill counter that gates the stage ladder; the stand survives the Day-365 rollover; harvest mints a graded grain lot and a straw lot; storage ages and spoils the lot at Night; sale consumes the same persisted grade/moisture/DON/sprout truth; and NAV carries both the standing crop and the harvested lots. But several published promises around the crop are not delivered on the default path: the Feekes head-spray credit can never be earned, a mature stand left past its window is permanently unrecoverable on the whole-field path, the zoned and whole-field harvests enforce different calendar rules, winter wheat gets no Fusarium spray-window alert, and the unharvested carry-over marker has no live producer at all.

## Technical support

**Partially functional.**

- **Works:** `vernalizationIncluded` is threaded from the catalog into `createCropStand`; chill accrues at Night (`24 h` below `7 C`, `3.6 h` warm) and persists across the year boundary; `stageForStandGdd` holds a stand at `vegetative` until `600` hours are satisfied; frost/drown/hail/heat kill stamps `stage: 'failed'` with a death cause; harvest settles moisture, sprout, Fusarium grade, combine loss, nutrient export and a harvest summary; storage ages grade and moisture; sale prices persisted lot truth; NAV prices zones and lots.
- **Broken or missing:** Feekes 10.5.1 credit is unreachable for winter wheat (finding F1); the whole-field mature stand past Jul 20 has no recovery (F3); zoned harvest bypasses the year-offset window while zoned planting skips the catalog-window and final-planting pricing (F5); the whole-field wheat lot never carries `donRiskPct` while the zoned lot does (F6); winter wheat has no `CROP_SPRAY_WINDOWS` entry and no vernalization/winterkill alert (F8); the unharvested carry-over marker machinery has no live planting-row producer and excludes winter wheat anyway (F7); autumn replant of winter wheat is refused as `NO_REPLANT_WINDOW` and throws out of the Night completion (F4).

## Economic result

**Negative in the default 365-day horizon; conditionally positive in a 730-day run; not verified by execution.**

- In the default 365-day season the harvest window is unreachable: winter wheat harvest is year-1 run days 127–142, i.e. the harvest guard's one-based absolute day 492–507. The crop can only be marked as growing-crop NAV at day 365 (progress × potential × net price), never harvested, and the field stays occupied for the rest of the run. The system discloses this (`requiresMultiYear: true`, `harvestHorizonNotice`), but it does not refuse the planting.
- In a 730-day run the crop can be harvested and settled. Source-derived ceiling per acre (catalog magnitudes, not realized): grain `80 bu × 600 ¢ = 48,000 ¢`; seed expense `10%` floor share `= 4,800 ¢`; N reference `90 lb × 55 ¢ = 4,950 ¢`; the stand's valuation carries a `20%` harvest-cost share; straw minted at harvest is about `1,665 kg/ac × 12 ¢/kg ≈ 19,980 ¢/ac` of inventory (recoverable through `sell_bulk_lot`). At full yield the gross margin before fuel/labour is positive, but the realized number is unprobed and a wet head-emergence year loses `12–45%` of grain value through the unsprayable Fusarium branch.
- No budget is claimed as an outcome; the figures above are catalog arithmetic.

## Coverage caveats

- No runtime execution of any kind. Every behavioural claim is source-derived; committed tests and baseline JSON are cited as artifacts, not as executed results.
- `lat.md/web-client.md` and `lat.md/operator-dashboard.md` (UI docs, ~1,870 lines together) were read in bounded sections rather than end to end; they do not touch engine consequence paths. Every other non-test Markdown directly under `lat.md/`, plus `README.md` and `CHANGELOG.md`, was read.
- The committed `docs/reference/consequence-wheat-730d-baseline.json` is a boundary contract, not a 730-day engine trace (its own `notes` says so). It is committed-artifact evidence for intent, not proof that a 730-day winter-wheat season matures and harvests on a given seed.
- Exact maturity day in year 1 depends on seeded weather and soil temperature; no source-only derivation can prove the stand is mature inside the Jul 5–20 window. That is marked **not verifiable** in gate 1.
- Float/integer settlement magnitudes are quoted from source constants; no live market price was sampled.

## Deliverables in this folder

`README.md`, `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

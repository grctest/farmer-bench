# Consequence audit — peach orchard block (`20-peach-orchard`)

## Scope

One `peach` perennial block, audited as a multi-year NAV asset. `peach` is a key of
`src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` and is **absent** from
`src/farmbench/catalog/schemas.ts#CROP_IDS` (verified: 17 annual ids, no orchard ids).
Consequently there is no annual crop id, no planting operation and no catalog quote for a
peach block: the only identity is the engine block id and the state-derived ids
`PERENNIAL-<fieldId>` (NAV structure) and `FRUIT-<fieldId>-<year>` (fruit lot).

Parcels, labour, bins, liens and buyers are audited only as coupling paths. No source,
test, catalog, config or `lat.md/` file was modified; no tests, lint, typecheck,
`lat check`, full checks or live provider were run.

## Run identity (recorded, not re-probed)

| Field | Value | Basis |
|---|---|---|
| Seed | `1` (default); repeats `2`, `3` specified but not executed | prompt default |
| Ruleset | `standard` | prompt default |
| Opening scenario | canonical opening from `src/farmbench/engine/scenario.ts` — field `F-001`, `acres: 40`, `STARTING_CASH_CENTS = 10_000_000`, `OPERATING_LINE_CENTS = 5_000_000` | source-verified |
| Observability / detail | `full`; livestock detail `herd` | prompt default |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` | prompt default |
| Horizon | 365 days scored; 730 days for bearing/removal/multi-year claims; `realism_v1` where weather seams matter | prompt §1.10 |
| Profile facts | Peach orchard, 800 chill hours, dormant days 350–60 (wrap), thin days 90–150, bearing at 3 years, `biennialStrength 0.12`, `targetCropLoadPct 60`, `1_500_000¢/ac` establishment, `22_000¢/ac` prune, `30_000¢/ac` thin, `15_000 lb/ac` at `50¢/lb` | source-verified (`PERENNIAL_PROFILES.peach`) |
| Runtime probe | **Not re-probed.** No fixed-seed dispatcher probe was authorized; no calls/hashes recorded. | operator constraint |

**Evidence classes used below.** **source-verified** = read directly from current
`src/farmbench/**` symbol and its callers; **committed-artifact** = `lat.md/**`,
`README.md`, `CHANGELOG.md`, catalog JSON; **runtime-probed** = none in this audit;
**historical** = prior `prompt_results/` only. Source-derived arithmetic is labelled
source-verified with an explicit note that the seeded noise draw was not probed.

## Overall verdict: **Partially functional**

The engine implements a coherent, bounded, persisted peach-block lifecycle: priced
establishment into a NAV structure, windowed once-per-year prune/thin, a three-year
bearing gate, one fruit lot per bearing year, quality-graded book-value sale, paid
disposal of refused grades, lien-guarded settlement and resale-basis removal. All ten
gates are at least partially supported at the engine level. However, five material
chains break before settlement: the canonical opening cannot fund a 40-acre block;
no live caller writes frost-harvest risk into a block harvest; no live caller writes
disease pressure, so replant spread cannot start; the bearing-year harvest alert is
suppressed for most of the bearing year; and refused-grade lots remain fully counted
in NAV. These are defects of reachability, observability and valuation rather than
state corruption.

### Technical-support result

**Partially functional.** Public tools reach establish/prune/thin/harvest/sell/
record/remove and the read tools; owner hours, once-per-year guards, wrap-aware care
seasons, bounded history, integer settlement and replay guards are present. Gaps:
advisory-only owner-hour cap when the `wellbeing` seam is absent; pre-window "late"
text on non-wrap windows; `nextOpenDay` reports a closed window's start; removal
refusal drops the enabling tool; `get_perennial_status` publishes only an alert count.

### Economic result

**Partially functional / not monetisable in the scored horizon.** A 40-acre peach
block costs 60,000,000¢ to establish against 10,000,000¢ opening cash, and bearing
opens at age 3. Within a 365-day run no lot can exist. On a multi-year fixture a
well-cared bearing harvest is worth roughly 27,000,000¢ at the formula midpoint
(noise unprobed), so economics are plausible only outside the scored horizon; the
refused-lot NAV overstatement and the missing frost/disease gates distort that
result. Support cost (owner hours, ledger postings) is separate from viability.

## Coverage caveats

- `PERENNIAL_RUN_HORIZON_YEARS` is derived as `ceil(365/365) = 1`; `bearsWithinHorizon`
  is therefore `false` for peach even when a fixture runs past year 2. The
  `get_perennial_profiles` field `noMonetizationPath` is `true` and
  `inHorizonSaleOutlet` is `null` for peach — source-verified, not an invented id.
- `recordBlockSkippedYear` and `recordBlockDiseasePressure` have **no live caller** in
  `src/`; the skipped marker is written only by a later `harvestBlock` backfill, and
  disease never starts in play. Both are reported as gaps, not as live consequences.
- `disposePerennialFruitLot` is reachable only through donation / forced-sale /
  processing fallbacks, not through a dedicated registry entry; that is the documented
  single paid exit and is treated as live via those callers.
- `chillHours` is display/profile-only; no engine consequence exists.
- No cold-chain or holding-time seam exists on fruit lots; `FRUIT_INSTANT_SALE_BASIS`
  is a published disclosure, not a missing mechanic invented by this audit.

## Deliverables

- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`

Prior `prompt_results/consequences/crops/peach-orchard/` and sibling entity-readiness
reports were read as historical leads only; none of their prose was treated as current
truth. See `findings-and-fixes.md#resolved-since-prior-audit`.

# Consequence audit - sheep (`sheep`)

Source-first consequence audit for the catalog sheep enterprise: grazing and mineral
neglect -> parasites, foot lameness, copper toxicity -> flock-wide disease, predation
and mortality debt -> wool, lamb and cull grade loss -> buyer refusal and multi-year
flock memory.

## Scope

- Enterprise: catalog species `sheep` (`src/farmbench/catalog/data/animals/animals.json`,
  committed-artifact): units `8-80`, housing `pasture`, feeds `layer-ration`/`hay`/
  `silage`/`sheep-mineral`, products `lamb`/`wool`/`manure`, 2 kg feed and 5 L water per
  head-day, purchase 25,000 cents/head.
- Coupled systems audited only where they carry sheep consequences: paddock grazing,
  mineral/copper channel, hoof/parasite chores, wool clip and sale, lamb/cull processing,
  predation/guardian dogs, sale gate, ledger and NAV.
- Herd ids are persisted `HerdState.id` values allocated from the persisted high-water
  mark (`src/farmbench/tools/livestock/registry-livestock-sales.ts#allocateHerdId`).
  Wool lots are `WOOL-<yearIndex>-<herdId>`
  (`src/farmbench/engine/livestock-husbandry.ts#applyWoolClip`).

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`/`3` specified, **not executed** |
| Ruleset | `standard` per the prompt default. Source note: `src/farmbench/engine/run-config.ts#resolveRunConfig` always resolves `rulesetId: 'realism_v1'` |
| Opening scenario | canonical `buildStartingState`: one opening herd `H-001` (layer), so a sheep flock must be bought |
| Observability / livestock detail | `full` / prompt default `herd`. Source note: `src/farmbench/engine/run-config.ts#resolveLivestockDetail` defaults to `individual` under `realism_v1`; both detail paths are traced where they differ |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for multi-year flock memory |

**runtime-probed: none.** No probe was authorized and none was run. No tests, lint,
typecheck, `lat check`, full check chain or live provider was executed.

## Evidence classes

- **source-verified** - read directly in current `src/farmbench/**`.
- **committed-artifact** - read in `lat.md/**`, `README.md` or `CHANGELOG.md` (and the
  committed catalog JSON).
- **runtime-probed** - none in this audit.
- **historical** - prior `prompt_results/**` audits, used only as leads.

A helper, constant, notice or schema with no live caller is not credited as an
implemented consequence. Where the design docs and source disagree, source wins and the
disagreement is recorded.

## Overall verdict

**Partially functional.** Technical support: **partial**. Economic support: **partial**.

Live and source-verified strengths:

- Grazing rest is clock-based: `PADDOCK_REST_DAYS_REQUIRED` 21, `RESIDUAL_MIN_CM` 8,
  `PARASITE_GAIN_PER_GRAZE_DAY` 0.05, `PARASITE_DECAY_PER_REST_DAY` 0.95
  (`src/farmbench/engine/grazing.ts`). `#advancePaddocksNight` runs from
  `src/farmbench/engine/livestock.ts#updateLivestock` at Night; a herd standing in a
  paddock keeps its rest clock at zero.
- Paddock parasite load reaches the herd: `src/farmbench/engine/livestock-husbandry.ts#parasiteLoadForHerd`
  is consumed by `src/farmbench/engine/livestock-tick.ts` for intake, health penalty,
  realized-loss notice, a `PADDOCK_PARASITE_LOAD` notice at load >= 0.3 and a
  consequence mortality share.
- Copper poisoning from cattle `mineral-mix` is a real disease: dose stamps (capped at
  `MAX_COPPER_DOSE_STAMPS` 16), per-head attribution capped at `COPPER_DOSING_PER_HEAD_CAP`
  100 with disclosure, 28-day `COPPER_TOXICITY_WITHDRAWAL_DAYS` withdrawal, vet cost and
  sale block through the treatment/individual-withdrawal gate
  (`src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`).
- The annual wool clip is single-authority per herd-year (`applyWoolClip`) and graded
  from persisted fleece state (`woolGradeForHerd` -> `fleeceConditionGrade`); sale prices
  the settled lot grade (`sellLivestockProduct` -> `settledLotPriceCents`).
- Sheep carcass grade (`sheepCarcassGradeForHerd`) consumes condition, health,
  quarantine and cull class at both `process_livestock` and `send_to_processing`; the
  processor gate refuses clinically sick, quarantined, withdrawal-blocked and
  sub-welfare-floor loads.
- Predation, barn hygiene, guardian assignment and dead-stock disposal are real
  persisted consequences once a herd is registered with `manage_predation`.

Gaps established in this audit (see `findings-and-fixes.md`):

- A second full wool clip can be minted across the day-365 boundary because the clip
  guard is year-index equality, not elapsed growth (F1, High).
- The wool clip mints a valued inventory lot with no ledger posting, unlike the
  `collect` path's inventory/livestock_sales pair (F2, High).
- The lot-level residue probe reads only group treatment records; cash product
  outlets are currently saved by the live herd gate that runs first, but an outlet that
  skips it (donation/neighbour sale, F12) or a lot whose source herd was retired does
  not see per-individual copper withdrawal (F3, Medium).
- Wool contamination, storage quality and elapsed fleece growth are not modelled;
  `fleeceConditionGrade`'s `moistureTaint` leg has no caller passing `true`, and a
  never-shorn flock grades B (F4, Medium).

## Technical-support result

**Partial.** Trigger, immediate state, bounded progression, persistence, observation and
recovery are all reachable for grazing/parasite pressure, copper poisoning, disease,
predation (opt-in), carcass grading and the wool clip. Propagation reaches the lamb
product path, neighbouring herds through the disease introduction multiplier, and
guardian capacity. The missing technical legs are the lameness score to cull class (F6),
the per-chore claim guard (F9), and the product-side contamination/storage truth (F4);
the lot-level withdrawal probe is a defense-in-depth gap (F3) behind the live gate.

## Economic result

**Partial.** Wool has real grade pricing and a real buyer multiplier, but the year-boundary
double clip (F1), the unposted clip asset (F2), the free `shear_wool` versus the paid
`husbandry_task shear` (F5), and the swine-only manure handling wage (F7) mean the sheep
enterprise's costs and NAV are not consistently settled. No seed was executed, so no
profitability claim is made.

## Coverage caveats

- No runtime evidence. Seeded outcomes (parasite build-up, copper deaths, predation
  kills, wool grade paths, processor refusals) are derived from source, not observed.
- Gate 10 is **not verified** without an executed second season.
- Prior sheep audits are historical leads only; each is re-checked in
  `findings-and-fixes.md#resolved-since-prior-audit`.
- The prompt default detail `herd` and the live default `individual` disagree; findings
  that depend on that distinction (individual copper withdrawal stamps) say so.

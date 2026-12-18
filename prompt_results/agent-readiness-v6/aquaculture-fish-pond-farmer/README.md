# Agent-readiness v6 audit - the aquaculture / fish-pond farmer

**Scenario:** `prompts/scenario-prompts/14-aquaculture-fish-pond-farmer.md`
**Audited:** 2026-12-18, source-only (no test, check chain, dispatcher probe or live model provider).
**Evidence classes used:** `source-verified` (current source read in this audit), `committed-artifact` (checked-in reference artifacts, docs and tests), `historical` (prior `prompt_results/` reports used only as leads). No `runtime-probed` behavioural claim is made anywhere in this report.

## Overall verdict: Partially functional

The pond is a real, self-contained enterprise: eight fish tools are registered exactly once, the aquaculture Night pass is in the canonical tick system, pond state persists on an optional seam, and build/stock/care/grow/sale all have real engine handlers, observation rows and NAV reads. But **a complete cycle is not reachable through the public tool surface**: the fish harvest work order cannot be activated (no machine in the catalog covers crop `fish`), and `harvest_fish_pond` requires an active order. A committed unit test gets past this only by forcing `status: 'active'` by hand. The first cycle also cannot be completed by the scheduler: a completed fish harvest order is deliberately skipped by crop settlement and never calls the pond harvest.

Beyond the harvest blocker, the pond has an exploitable capital seam: its structure can be sold while the pond keeps operating (and the build debits `equipment` while the sale credits `structures`), and structure condition can be restored at 400 cents/point against a 400,000 cents/acre basis. Ordinary fish refusals are also unregistered result codes, so the dispatcher converts them into `HARNESS_ERROR`.

## Results, separated

### Technical support: Partially functional

| Stage | Verdict |
|---|---|
| 1. Orientation | Partially functional |
| 2. Build | Partially functional |
| 3. Stocking and care | Partially functional |
| 4. Growth window | Partially functional |
| 5. Harvest | **Not functional** (work order cannot be activated) |
| 6. Sale | Partially functional (engine path works; provider schema omits `quantityLb`) |
| 7. Profit and repeatability | Not verifiable (source-only) - the technical loop cannot complete |

Positive technical facts (`source-verified`):
- exactly one registry entry each for `build_fish_pond`, `create_fish_harvest_work_order`, `stock_fish_pond`, `harvest_fish_pond`, `sell_fish`, `get_fish_pond_status`, `manage_fish_pond` and `advance_aquaculture_night`, all in `src/farmbench/tools/registry/crop-animal-expansion.ts:474-841`;
- `createAquacultureSystem` is part of `createStandardSystems` and `standardSystemNames` (`systems.ts:116-126,141,188`), so `advanceAquacultureNight` runs once per Night on the canonical `runTick` path;
- `advance_aquaculture_night` is now a read-only preview; it cannot double-advance a live session (`crop-animal-expansion.ts:809-842`);
- pond state is the optional `ExtendedSystemsState.aquaculture` seam, activated by pond count (`active-domains.ts:31-33`), and `assertExpansionState` validates pond caps, unique ids, fingerling caps and 0..100 percentages (`invariants-extra.ts:222-257`);
- the fish price has one catalog authority: the `fish-cents-per-lb` provisional row (`provisional.ts:829-837`) resolved by `fishProvisionalPrice` (`animal-enterprises.ts:81-108`);
- the fish-lien guard is shared by the tool and the engine sale (`lender.ts:924-934`, called at `animal-enterprises.ts:1559`);
- pond status and alerts reach observation (`observe-views.ts:5380-5410`, `observe-alerts.ts:1935-...`), and both NAV bases read the pond structure and fish lots.

### Economic result: Not verifiable on current evidence

There is no committed fish-cycle anchor and no fixed-seed dispatcher probe was authorised. The committed generic reference baseline (`docs/reference/scripted-year-baseline.json`, ruleset `standard`, opening NAV 35,110,638 cents) is unprofitable on seeds 1/2/3 with `harvestedCropLots: 0`, but it is a generic passive-year artifact, not this persona, and it cannot establish pond profitability.

Source arithmetic (published constants, `source-verified`):
- fingerling + feed is 300 cents/fish; a mature survivor yields 1.5 lb at 500 cents/lb, i.e. 750 cents × grade multiplier (A 1.1, B 1.0, C 0.85);
- break-even survival is therefore 40% at grade B, 36.4% at A and 47.1% at C, against a 40% survival floor - grade B at the floor breaks even on stocking alone, before 500-cent care visits, 5-cent/death disposal and structure wear; grade C at the floor always loses;
- pond capital is 400,000 cents/acre. The canonical opening has 10,000,000 cents cash and a 5,000,000-cent operating line. Buying out the leased home 40 is 180,000 cents/acre (the lowest catalog price) = 7,200,000 cents plus 2% closing, and a 40-acre pond then costs 16,000,000 cents - more than the remaining cash plus the whole operating line. Even the cheapest 35-acre parcel plus its pond (6,300,000 + 14,000,000) exceeds cash + line before collateral headroom or crop profit.

One seed cannot establish persona profitability, and no seed was dispatched.

## Persona configuration recorded for this audit

- seed `1` (the repository's fixed-seed fallback; `FARMBENCH_SEED_MODE` defaults to `fixed`) - **not dispatched**;
- ruleset `realism_v1` (`src/farmbench/engine/run-config.ts:233`);
- opening scenario `standard` (`buildStartingState`): one 40-acre **leased** field `F-001`, cash 10,000,000 cents, operating line 5,000,000 cents, no `labour` seam, no `water` seam, opening NAV 35,110,638 cents in the committed reference;
- horizon 365 days / 1,460 ticks, one crop year;
- difficulty `standard`, observability `full`, perturbation `baseline`, stance `pragmatist`.

Every stage document repeats this line: `seed 1 · realism_v1 · standard opening · 365 days · source-only`.

## Files in this folder

| File | Contents |
|---|---|
| `stage-1-orientation.md` | Discovery tools, what discloses ponds and what omits them |
| `stage-2-build.md` | `build_fish_pond`, ownership, whole-field rule, capital, structure and NAV |
| `stage-3-stocking-and-care.md` | `stock_fish_pond`, `manage_fish_pond` care/aerate/treat/repair |
| `stage-4-growth-window.md` | `advanceAquacultureNight` in the canonical tick, growth, survival, oxygen, disease, water, wear |
| `stage-5-harvest.md` | Harvest work order, activation blocker, scheduler completion, lot creation |
| `stage-6-sale.md` | `sell_fish`, lien, FIFO, grade pricing, ledger, schema surface |
| `stage-7-profit-and-repeatability.md` | Posting reconciliation, both NAV bases, restocking, second cycle, economics |
| `findings-and-fixes.md` | All 21 findings ranked, with exact fixes and positive/negative regression scenarios |
| `verification.md` | Method, named-symbol check, claim-to-evidence map, reviewer re-checks, what was not verified |

## Prior evidence used only as leads

- `prompt_results/consequences/animals/10-fish-pond/` (FB-FISH-01..16) and `prompt_results/entity-readiness/animals/fish-pond/` are **historical**. Every carried lead was re-derived from current source before it was kept; `FB-FISH-06` and `FB-FISH-11` were re-quantified, `FB-FISH-10` was narrowed to what is still missing, and the prior claim that the harvest path is reachable is false today.
- The scenario notes preserve `F14-04` (`sell_fish` ignores the caller `lotId`) as still open; it is kept under that id.
- No prior v6 report for this scenario was available on disk, so no v6 status was carried over.

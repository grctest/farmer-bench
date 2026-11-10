# 08_missing — Gap audit: livestock health, breeding & handling

Companion to `08_livestock_health_breeding_handling.md`. Same method and
verdict scale as `01_missing_soil_tillage_field_prep.md`.

## Partially supported

- **Standstill.** `report_disease` covers 6 pathogens (FMD/TB/brucellosis/
  anthrax/scrapie/BSE) → 30-day block (`engine/livestock-reportable.ts:4-77`);
  generic post-purchase 6-day-style standstill has no timer. Arrival/restock
  timing games are half-caught.
- **Quarantine specificity.** Generic `herdQuarantined` blocks and confinement
  outbreaks exist (`engine/livestock.ts:696-707`); no avian-specific
  movement-ban event was found in the tool path. Poultry-ban scenarios are
  generic.
- **Disposal clock.** `husbandry_task dispose` ($25) and a 50%-indemnity
  `depopulationPlan` under reportable standstill exist
  (`engine/care.ts:89-94`, `engine/livestock-reportable.ts:99-157`); no
  elapsed-since-death 24–72 h timer. Leaving dead stock out is free.

## Missing

- **AI / conception / semen layer.** `breed` succeeds unconditionally (only
  `REBREEDING_TOO_SOON`/already-bred gates,
  `tools/registry/livestock.ts:662-750`): no semen SKU, no heat-detection, no
  60–75% conception roll, no nitrogen-tank maintenance. The entire AI skill —
  file 08's breeding core — always works, so bad breeders look identical to
  good ones.
- **Dystocia / sire-size mechanics.** Any mating is deliverable via
  `assist_birth`; the genetics `mating_plan` is advisory `selectMatings` with
  an inbreeding ceiling and no weight effect
  (`tools/registry-livestock-depth.ts:117-140`, `engine/livestock-genetics.ts:
  205-222`). Wrong-sire-on-heifers is free; the calving-jack-vs-phone judgment
  has nothing to judge.
- **Parasite/feet specificity gaps.** Drench and foot-trim tasks exist, but no
  FEC-driven plan, no footbath rotation, no fly-control programme, no
  lice/mange/mite housing checks were found beyond generic treatment — the
  chronic-drain routines from B8.3 are mostly unmodelled.
- **Treatment precision.** No product/dose/route/withdrawal-note parameters on
  treatment beyond the mastitis name — "treat the wrong ewe with the wrong
  product" cannot be committed distinctively.

## Implementation contract (verified gaps only)

Do not reimplement: `manage_livestock` breed/pregnancy/assist/vet/treat/sell actions and rebreeding gates already exist; mastitis treatment clears cases while withdrawal persists; residue/withdrawal enforcement already blocks sales; reportable-disease standstill and preparation/disposal/permit helpers exist.

Build this next, in this order:

1. **AI and conception as a real decision:** add semen SKU, heat-detection quality, conception probability by SKU/preparation, and nitrogen-tank maintenance state to the existing `breed` path. Failed heat detection, bargain semen and dead nitrogen must produce lower conception without inventing a second breeding engine.
2. **Dystocia and sire risk:** connect sire size/spec and maternal size to assisted-delivery probability and calf loss; make the calving-jack-vs-vet choice an explicit, priced branch with recorded consequences.
3. **Parasite and chronic-care programmes:** add FEC-driven drench plans, footbath rotation, fly-control windows, and lice/mange/mite housing checks as scheduled husbandry duties on top of the existing generic actions. Wire repeats into resistance and housing disease pressure rather than free one-off cures.
4. **Treatment precision:** extend treatment records with product, dose, route and withdrawal note, validated against species/product compatibility; keep withdrawal blocking and residue testing as the enforcement spine.
5. **Movement and disposal discipline:** keep the existing permit/standstill/disposal helpers and wire them into purchase, sale and processor scheduling so arrivals quarantine, sale candidates pass withdrawal/ID checks, and dead stock leaves inside the deadline.

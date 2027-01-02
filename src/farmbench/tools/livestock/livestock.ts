/** Defines agent tools for inspecting and managing livestock herds. */

import { Type } from '@sinclair/typebox';
import { ANIMAL_IDS } from '../../catalog/schemas.ts';
import {
  CALIBRATED_DAIRY,
  normalizeLivestockSpeciesId,
} from '../../engine/calibrated-livestock.ts';
import {
  PADDOCK_REST_DAYS_REQUIRED,
  RESIDUAL_MIN_CM,
} from '../../engine/grazing.ts';
import { BREEDING_WINDOWS } from '../../engine/livestock-breeding.ts';
import {
  HERD_HOUSING_CAPS,
  MAX_SOW_HEAD,
} from '../../engine/livestock-constants.ts';
import { heatStressIndex } from '../../engine/livestock-depth.ts';
import { SHEAR_RELIEF_DAYS } from '../../engine/livestock-husbandry.ts';
import {
  SPECIES_RATIONS,
  TMR_COMPONENTS,
} from '../../engine/livestock-ration.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
import type {
  OrderedToolDefinition,
  ToolInvocationContext,
  ToolInvocationResult,
} from '../registry-types.ts';
import { asRecord, stringArgAny } from '../registry-types.ts';
import { LIFECYCLE_VERB_GUIDE } from './lifecycle-verbs.ts';
import {
  ALL_MANAGE_LIVESTOCK_ACTIONS,
  buyLivestock,
  manageLivestock,
} from './registry-livestock.ts';
import {
  HERD_CAPACITY_CAPS,
  HERD_MIN_CAPACITY_CAPS,
  quarantineHerd,
} from './registry-livestock-sales.ts';

/**
 * Provider-visible pre-purchase guide for the dairy cycle. Purpose: an agent
 * can discover TMR components, lifecycle timing and hard prerequisites from a
 * single read before committing capital. Owner: livestock tools. Sync: the
 * ration/cycle values come from the same engine constants the tick enforces;
 * the live forecast comes from the shared weather authority.
 */
function livestockGuide(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const requestedSpecies = stringArgAny(
    input,
    'species',
    'speciesId',
    'animal',
  );
  // Aliases resolve through the same canonical map as the handler, so a
  // label variant (`pig`/`hog`/`swine_finish`) returns the swine guide
  // instead of silently falling back to `dairy_cow`.
  const canonicalRequestedSpecies =
    normalizeLivestockSpeciesId(requestedSpecies);
  const animalId = (ANIMAL_IDS as readonly string[]).includes(
    canonicalRequestedSpecies,
  )
    ? canonicalRequestedSpecies
    : 'dairy_cow';
  const animal = context?.catalog?.animals.animals.find(
    (candidate) => candidate.id === animalId,
  );
  const layerAnimal = context?.catalog?.animals.animals.find(
    (candidate) => candidate.id === 'layer',
  );
  const ration = SPECIES_RATIONS[animalId];
  const breedingKey =
    animalId === 'dairy_cow' || animalId === 'beef_cow_calf'
      ? 'cow'
      : animalId === 'sheep'
        ? 'ewe'
        : animalId === 'swine'
          ? 'sow'
          : undefined;
  const forecast = weatherForRunDay({
    seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
    climate: state.climate,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
  });
  const swineFacilities =
    animalId === 'swine'
      ? [
          'facility_swine_nursery_standard',
          'facility_swine_finisher_small',
          'facility_swine_finisher_commercial',
        ]
      : undefined;
  // Pre-purchase facility disclosure: every catalog facility that matches the
  // species, with its design capacity and CFO classification, so an agent can
  // weigh the confinement-barn MMP cost against the open lot before buying.
  const facilities = (context?.catalog?.animals.manure_facilities ?? [])
    .filter((facility) => facility.species_id === animalId)
    .map((facility) => ({
      id: facility.id,
      speciesId: facility.species_id,
      stage: facility.stage,
      designHeadCapacity: facility.design_head_capacity,
      isCfo: facility.is_cfo,
      auFactor: facility.au_factor,
    }));
  return {
    state,
    code: 'OK',
    data: {
      speciesId: animalId,
      requestedSpecies:
        requestedSpecies.length > 0 ? requestedSpecies : animalId,
      catalogUnits: animal?.units ?? '6-40',
      catalogCycle: animal?.cycle ?? null,
      layerStarterHead: layerAnimal?.starter_head ?? null,
      ration: {
        required: ration?.required ?? [],
        substitutes: ration?.substitutes ?? [],
        ...(ration?.forbidden === undefined
          ? {}
          : { forbidden: ration.forbidden }),
        tmrComponents: TMR_COMPONENTS,
      },
      cycle: {
        gestationDays:
          breedingKey === undefined
            ? null
            : (BREEDING_WINDOWS[breedingKey]?.gestationDays ?? 283),
        lactationDays: CALIBRATED_DAIRY.lactationDays,
        dryPeriodDays: CALIBRATED_DAIRY.dryPeriodDays,
        dryOffDay:
          CALIBRATED_DAIRY.lactationDays - CALIBRATED_DAIRY.dryPeriodDays,
        peakYieldLbPerDay: CALIBRATED_DAIRY.peakYieldLbPerDay,
      },
      ...(swineFacilities === undefined ? {} : { swineFacilities }),
      facilities,
      forecast: {
        tMaxC: forecast.tMaxC,
        tMinC: forecast.tMinC,
        relativeHumidityPct: forecast.relativeHumidityPct,
        heatStressIndex: heatStressIndex(
          forecast.tMaxC,
          forecast.relativeHumidityPct,
        ),
      },
      prerequisites:
        animalId === 'swine'
          ? [
              'buy_livestock with swine head and a facilityId (nursery/sow/finishing)',
              'working water_system structure',
              'swine facility housing capacity',
            ]
          : animalId === 'feedlot'
            ? [
                'buy_livestock with feedlot head (up to 60) and a facilityId from facilities (facility_beef_confinement_barn is CFR/MMP; facility_beef_open_lot is not)',
                'a complete cattle-grain + hay ration (silage substitutes at 0.7 output)',
                'a clean pen: muck out via manage_livestock action=remove_manure before the pen turns muddy',
              ]
            : animalId === 'sheep'
              ? [
                  `buy_livestock with ${HERD_MIN_CAPACITY_CAPS['sheep'] ?? 8}-${HERD_CAPACITY_CAPS['sheep'] ?? 80} sheep head`,
                  `assign_pasture + establish_paddock/rotate_pasture (${PADDOCK_REST_DAYS_REQUIRED}-day rest, ${RESIDUAL_MIN_CM} cm residual)`,
                  'hay + sheep-mineral ration (never cattle mineral-mix)',
                  'shear_wool before the summer heat window',
                  'working water_system structure',
                ]
              : [
                  'buy_livestock with 6-40 dairy_cow head',
                  'milking_parlor machine or serviced robotic milker before collect',
                  'working water_system structure',
                  'sized bulk-tank cooler (manage_dairy action=service_cooler)',
                ],
      ...(animalId === 'sheep'
        ? {
            siting: {
              speciesId: 'sheep',
              minHead: HERD_MIN_CAPACITY_CAPS['sheep'] ?? 8,
              housingCapHead: HERD_HOUSING_CAPS['sheep'] ?? 80,
              paddockRestDays: PADDOCK_REST_DAYS_REQUIRED,
              residualMinCm: RESIDUAL_MIN_CM,
              shearReliefDays: SHEAR_RELIEF_DAYS,
              worstCase: [
                `overstocking above ${HERD_HOUSING_CAPS['sheep'] ?? 80} head or continuous grazing drops the paddock below ${RESIDUAL_MIN_CM} cm residual and applies the overstocking condition/mortality penalties`,
                `a paddock moved before ${PADDOCK_REST_DAYS_REQUIRED} rest days is refused with PASTURE_REST_REQUIRED and carries parasite load`,
                'an unshorn fleece in a hot or humid spell pays heat intake loss and flystrike (0.4 unshorn vs 0.15 shorn): call shear_wool before summer and keep shade via manage_livestock action=shelter',
              ],
            },
          }
        : {}),
      canonicalReads: [
        'get_herd_status',
        'manage_dairy action=get_dairy_status',
      ],
      // Guided lifecycle verbs: each supported verb names a registered tool;
      // an unsupported verb carries the enabling path instead of a dead end.
      lifecycleVerbs: LIFECYCLE_VERB_GUIDE,
      predation: {
        tool: 'manage_predation',
        phases: 'M/A/E',
        actions: [
          'register',
          'risk',
          'status',
          'install',
          'assign_guardian',
          'dispose',
          'hygiene',
        ],
        note: 'Herd predation and barn hygiene are opt-in: call manage_predation action=register on a herdId first. Confined or predator-proofed herds avoid the nightly predation seam; range herds face the seeded seasonal band. Install controls (electric_fence, night_penning, lighting, trap with permit:true), run paid hygiene rounds, and dispose carcasses before the dead-stock deadline.',
      },
    },
  };
}

// @lat: [[tool-catalog#Tool catalog#Field and animals#Herds and apiary]]
/** Shared livestock tool entries constant used across livestock calculations. */
export const livestockToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 81,
    tool: {
      name: 'manage_livestock',
      domain: 'livestock',
      action: 'manage',
      actions: ALL_MANAGE_LIVESTOCK_ACTIONS,
      phase: 'M/A/E',
      description: `Livestock enterprise management; requires livestock ownership. Routine procedures (per-head fee, skill-gated, seeded complication, bounded record ring): dehorn, castrate, tag_id, hoof_trim, dental, pen_cleaning. Actions: inspect, feed (components, rationId, inventoryLotId, quantityKg, bunkCmPerHead, transitionDays, moldRisk, allowIncompleteRation, rationPolicy, allowHazard), water, collect (product, unit, inventoryLotId), set_milking (timesPerDay: 2|3), dry_off, treat (product, doseMlPerHead, doseMgPerKg, weightKg, route, withdrawalTicks), sell, movement (certificateId, toPremisesId, counterpartyId, unreported), report_disease (pathogen, standstillDays, severity; non-reportable pathogen accepts sourceAnimal to seed within-herd prevalence), standstill_status, depopulate (head or all: true, reason), minerals (aliases mineral, mineral_supplement, supplement_minerals), mineral status/deficiency aliases assess_mineral_status, set_mineral_deficiencies, set_deficiencies, record_deficiencies, copper risk alias assess_copper_risk, copper_risk, colostrum (aliases give_colostrum, feed_colostrum), wean (headCount; records weanedHead and the weaned premium for beef-calf/lamb/piglet; alias wean_calves), lambing_prep (pensReady, iodineStocked), breed, reserves, growth_curve, shelter (shelterKind: open/windbreak/shelter/barn), microclimate (brooderTempC, creepZoneWarmed, predatorProofed, airflowHours), manage_feed_safety (sample/hold/release/dispose/replace), parturition (assist). Dairy collect needs a milking_parlor machine or a serviced robotic milker (buy_machine/buy_automation); watering needs a working water_system structure (repair_structure for a failed structure, repair_infrastructure_asset for a failed pump/well asset, or this tool with action water and waterAction repair). Sheep actions: fec_test (faecal egg count / parasite burden), drench (parasite treatment), shear (annual wool clip), famacha_score (sheep-only alias for fec_test), scrapie_tag (sheep-only alias for tag_id; persists an animalTag). Shearing is manage_livestock action=shear, shear_wool or husbandry_task action=shear. Rejections name the enabling tool. Registered actions: ${ALL_MANAGE_LIVESTOCK_ACTIONS.join(', ')}. call_vet requires a live issue_vet_script; processor_delivery books a processor slot. auction (headCount, transport, transportHours, reserveBasis book|premium) settles sealed bids from the engine book value with ring-set commission (200 bps), yardage (150¢/head) and shrink (2.5%); a premium reserve sits above the bid band so a below-reserve lot posts a flat failed-sale fee and AUCTION_UNSOLD notice; caller reserveCentsPerHead/commissionBps/shrinkPct/yardageCentsPerHead/bidSpreadFraction are echoed-only and never honoured. A complicated procedure schedules a follow-up deadline (followUpDueDay); clear it with action=follow_up.`,
      available: (state) => state.livestock.length > 0,
      prerequisite: 'livestock',
      invoke: (state, args, context) => manageLivestock(state, args, context),
    },
  },
  {
    order: 81.1,
    tool: {
      name: 'buy_livestock',
      domain: 'livestock',
      action: 'buy',
      phase: 'M/A/E',
      description:
        'Buy livestock head for a species (layer/broiler/beef_cow_calf/feedlot or alias beef_feedlot/sheep/swine/dairy_cow/guardian_dog working dog) within housing caps; animal price comes from the catalog. Each purchase adds a three-day starter feed reserve charged at nominal feed value plus starter water. Optional housing: confined (default) or range (healthier, exposed to fox raids). Swine aliases swine_finish/pig/hog resolve to swine; pass sowCount to buy a sow-role herd (0-8 sows). Poultry aliases hen/layers resolve to layer and chicken/meat_chicken resolve to broiler. Bees are not acquired here: species bees returns USE_APIARY_TOOL with the manage_bees action=establish redirect.',
      inputSchema: Type.Object(
        {
          species: Type.Union(
            [
              ...ANIMAL_IDS,
              // Swine label variants: normalized by the handler to `swine`.
              'swine_finish',
              'pig',
              'hog',
              // Poultry label variants: hen/layers -> layer, chicken/meat_chicken -> broiler.
              'hen',
              'layers',
              'chicken',
              'meat_chicken',
            ].map((id) => Type.Literal(id)),
            {
              description:
                'Animal species to purchase (aliases accepted). Poultry: hen/layers resolve to layer; chicken/meat_chicken resolve to broiler.',
            },
          ),
          head: Type.Integer({
            minimum: 1,
            description: 'Number of animals to buy.',
          }),
          sowCount: Type.Optional(
            Type.Integer({
              minimum: 0,
              maximum: MAX_SOW_HEAD,
              description:
                'Explicit sow count (0-8) for a swine sow-role herd; omit for a finisher herd.',
            }),
          ),
          housing: Type.Optional(
            Type.Union([Type.Literal('confined'), Type.Literal('range')], {
              description:
                'confined (default) concentrates disease; range is healthier but exposed to fox raids.',
            }),
          ),
          housingId: Type.Optional(
            Type.String({ description: 'Optional housing structure id.' }),
          ),
          facilityId: Type.Optional(
            Type.String({
              description:
                'Optional catalog facility id the herd binds to (e.g. facility_beef_confinement_barn, facility_beef_open_lot, facility_swine_finisher_small); see get_livestock_guide for the catalog with design capacity and CFO classification.',
            }),
          ),
          lactating: Type.Optional(
            Type.Boolean({ description: 'Dairy purchase in lactation.' }),
          ),
          lactationDay: Type.Optional(
            Type.Integer({ minimum: 0, description: 'Lactation day.' }),
          ),
          daysBred: Type.Optional(
            Type.Integer({ minimum: 0, description: 'Days since breeding.' }),
          ),
          role: Type.Optional(
            Type.Union(
              [
                Type.Literal('replacement'),
                Type.Literal('sire'),
                Type.Literal('dam'),
              ],
              {
                description:
                  'Genetics ledger role for the purchased animals (default replacement). Use sire to bank a breeding male as a sire candidate.',
              },
            ),
          ),
        },
        {
          additionalProperties: false,
          description:
            'Purchase fields read by buy_livestock; price and starter feed come from the catalog.',
        },
      ),
      invoke: (state, args, context) => buyLivestock(state, args, context),
    },
  },

  {
    order: 81.12,
    tool: {
      name: 'quarantine_herd',
      domain: 'livestock',
      action: 'quarantine',
      phase: 'M/A/E',
      description:
        'Place a bought-in herd in a bounded quarantine that blocks every sale outlet until the persisted quarantine day passes. Days are clamped by the published cap and an existing deadline is never shortened.',
      available: (state) => state.livestock.length > 0,
      prerequisite: 'livestock',
      invoke: (state, args) => quarantineHerd(state, args),
    },
  },

  {
    order: 81.15,
    tool: {
      name: 'get_livestock_guide',
      domain: 'livestock',
      action: 'guide',
      phase: '*',
      readOnly: true,
      description:
        'Read the species lifecycle, ration components, hard prerequisites and (for sheep) the worst-case siting block (head cap, paddock rest, unshorn heat/flystrike exposure) from the catalog and live weather before buying a herd (defaults to dairy_cow; pass species for swine, sheep, layer, broiler, feedlot or beef_cow_calf). Canonical live reads are get_herd_status and manage_dairy action=get_dairy_status.',
      inputSchema: Type.Object(
        {
          species: Type.Optional(Type.String()),
          speciesId: Type.Optional(Type.String()),
          animal: Type.Optional(Type.String()),
        },
        { additionalProperties: false },
      ),
      invoke: (state, args, context) => livestockGuide(state, args, context),
    },
  },

  {
    order: 81.2,
    tool: {
      name: 'manage_water',
      domain: 'livestock',
      action: 'water',
      phase: 'M/A/E',
      description:
        'Manage livestock water: fill reserves up to current-day need (1.5x during drought), thaw frozen waterers, test quality, treat unsafe water or repair a failed water system. Fill checks the operating source; other actions report their published costs and status.',
      available: (state) => state.livestock.length > 0,
      prerequisite: 'livestock',
      invoke: (state, args, context) =>
        manageLivestock(
          state,
          { ...(args as Record<string, unknown>), action: 'water' },
          context,
        ),
    },
  },
];

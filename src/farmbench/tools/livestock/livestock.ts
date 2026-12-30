/** Defines agent tools for inspecting and managing livestock herds. */

import { Type } from '@sinclair/typebox';
import { ANIMAL_IDS } from '../../catalog/schemas.ts';
import { CALIBRATED_DAIRY } from '../../engine/calibrated-livestock.ts';
import { BREEDING_WINDOWS } from '../../engine/livestock-breeding.ts';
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
import { buyLivestock, manageLivestock } from './registry-livestock.ts';
import { quarantineHerd } from './registry-livestock-sales.ts';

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
  const animalId = (ANIMAL_IDS as readonly string[]).includes(requestedSpecies)
    ? requestedSpecies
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
      forecast: { tMaxC: forecast.tMaxC, tMinC: forecast.tMinC },
      prerequisites:
        animalId === 'swine'
          ? [
              'buy_livestock with swine head and a facilityId (nursery/sow/finishing)',
              'working water_system structure',
              'swine facility housing capacity',
            ]
          : [
              'buy_livestock with 6-40 dairy_cow head',
              'milking_parlor machine or serviced robotic milker before collect',
              'working water_system structure',
              'sized bulk-tank cooler (manage_dairy action=service_cooler)',
            ],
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
      phase: 'M/A/E',
      description:
        'Livestock enterprise management; requires livestock ownership. Actions: inspect, feed (components, rationId, inventoryLotId, quantityKg, bunkCmPerHead, transitionDays, moldRisk), water, collect (product, unit, inventoryLotId), treat (product, doseMlPerHead, route, withdrawalTicks), sell, movement (certificateId, toPremisesId, counterpartyId, unreported), report_disease (pathogen, standstillDays, severity), standstill_status, depopulate (head or all: true, reason), minerals, colostrum, breed, reserves, growth_curve, shelter (shelterKind: open/windbreak/shelter/barn), microclimate (brooderTempC, creepZoneWarmed, predatorProofed, airflowHours), manage_feed_safety (sample/hold/release/dispose/replace), parturition (assist). Dairy collect needs a milking_parlor machine or a serviced robotic milker (buy_machine/buy_automation); watering needs a working water_system structure (repair_infrastructure_asset). Sheep-only aliases: famacha_score (FEC parasite check), scrapie_tag (persists an animalTag). Rejections name the enabling tool.',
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
        'Buy livestock head for a species (layer/broiler/beef_cow_calf/feedlot or alias beef_feedlot/sheep/swine/dairy_cow) within housing caps; animal price comes from the catalog. Each purchase adds a three-day starter feed reserve charged at nominal feed value plus starter water. Optional housing: confined (default) or range (healthier, exposed to fox raids).',
      inputSchema: Type.Object(
        {
          species: Type.Union(
            ANIMAL_IDS.filter((id) => id !== 'bees').map((id) =>
              Type.Literal(id),
            ),
            { description: 'Animal species to purchase.' },
          ),
          head: Type.Integer({
            minimum: 1,
            description: 'Number of animals to buy.',
          }),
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
                'Optional swine facility id (nursery, sow, or finishing) the herd binds to.',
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
        'Read the species lifecycle, ration components and hard prerequisites from the catalog and live weather before buying a herd (defaults to dairy_cow; pass species for swine, sheep, layer, broiler, feedlot or beef_cow_calf). Canonical live reads are get_herd_status and manage_dairy action=get_dairy_status.',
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

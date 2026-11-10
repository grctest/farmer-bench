/** Foundation tool entries for post-A-H seams; E2 owns the livestock/apiary/chains entries. */
import {
  buyerStanding,
  extractionLabour,
  honeyGrade,
} from '../../engine/apiary-quality.ts';
import { chainAuditReport } from '../../engine/chain-audit.ts';
import {
  competitorArenaSummary,
  publicCompetitorRows,
} from '../../engine/competitor-arena.ts';
import {
  defaultPremisesId,
  movementReport,
} from '../../engine/livestock-movements.ts';
import {
  colostrumStatus,
  mineralStatus,
} from '../../engine/livestock-nutrition.ts';
import { standstillStatus } from '../../engine/livestock-reportable.ts';
import {
  conditionScoreFromHealth,
  feedQualityFromValue,
  waterFreezeFraction,
} from '../../engine/livestock-reserves.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { runProvenanceFromState } from '../../runner/run-provenance.ts';
import { manageLivestock } from '../registry-livestock.ts';
import { manageBees } from '../registry-livestock-bees.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

interface FoundationPlaceholder {
  readonly order: number;
  readonly name: string;
  readonly domain: string;
  readonly action: string;
  readonly description: string;
}

const PLACEHOLDER_TOOLS: readonly FoundationPlaceholder[] = [
  {
    order: 130,
    name: 'get_herd_status',
    domain: 'livestock',
    action: 'get_status',
    description:
      'Return herd condition, feed/water quality, frozen water, premises, colostrum, mineral and standstill status.',
  },
  {
    order: 131,
    name: 'get_livestock_movements',
    domain: 'livestock',
    action: 'get_movements',
    description:
      'Return premises-ID movement records, certificates and standstill orders.',
  },
  {
    order: 132,
    name: 'give_colostrum',
    domain: 'livestock',
    action: 'colostrum',
    description:
      'Feed colostrum to newborn stock within the species window and record fed/missed calves.',
  },
  {
    order: 133,
    name: 'get_apiary_quality',
    domain: 'apiary',
    action: 'get_quality',
    description:
      'Return honey grade, extraction quality, buyer standing and chain-of-custody audit state.',
  },
  {
    order: 134,
    name: 'get_chain_audit',
    domain: 'chains',
    action: 'get_audit',
    description:
      'Return lifecycle-chain duty completion and missing-record audit rows.',
  },
  {
    order: 135,
    name: 'get_run_config',
    domain: 'runner',
    action: 'get_config',
    description:
      'Report explicit difficulty, observabilityLevel, perturbationProfile and other run-config provenance; defaults preserve the canonical standard run.',
  },
  {
    order: 136,
    name: 'get_shared_market',
    domain: 'competitors',
    action: 'get_shared_market',
    description:
      'Report the shared competitor market, labour, contractor and elevator arena.',
  },
  {
    order: 137,
    name: 'get_elevator_slots',
    domain: 'competitors',
    action: 'get_elevator_slots',
    description:
      'Report shared-elevator capacity bookings contested by the farm and NPCs.',
  },
  {
    order: 138,
    name: 'get_season_manifest',
    domain: 'season',
    action: 'get_manifest',
    description:
      'Placeholder for the persisted season attempt manifest and report bundle.',
  },
];

function herdStatus(state: FarmState, herdId: string) {
  return state.livestock
    .filter((herd) => herdId.length === 0 || herd.id === herdId)
    .map((herd) => {
      const feedReserveKg = herd.feedReserveKg ?? 0;
      const feedReserveValueCents = herd.feedReserveValueCents ?? 0;
      return {
        herdId: herd.id,
        speciesId: herd.speciesId,
        head: herd.head,
        healthPct: herd.healthPct ?? 100,
        conditionScore:
          herd.conditionScore ??
          conditionScoreFromHealth(herd.healthPct ?? 100),
        feedQuality: herd.feedQuality ?? {
          qualityScore: feedQualityFromValue(
            feedReserveKg > 0 ? feedReserveValueCents / feedReserveKg : 30,
          ),
        },
        waterQuality: herd.waterQuality ?? {
          qualityScore: 1,
          frozenFraction: waterFreezeFraction(10),
        },
        premisesId: defaultPremisesId(herd),
        movements: herd.movements?.length ?? 0,
        certifications: (herd.movements ?? [])
          .map((movement) => movement.certificateId)
          .filter((id): id is string => id !== undefined),
        colostrum: colostrumStatus(herd, state.clock),
        minerals: mineralStatus(herd, state.clock),
        standstill: standstillStatus(herd),
      };
    });
}

function apiaryQuality(state: FarmState, colonyId: string) {
  const entries = state.apiary.filter(
    (entry) => colonyId.length === 0 || entry.colony.id === colonyId,
  );
  return entries.map((entry) => {
    const grade =
      entry.honeyGrade === undefined
        ? honeyGrade({
            moisturePct: entry.honeyMoisturePct ?? 17.5,
            floralPurityPct: entry.honeyFloralPurityPct ?? 92,
            residueViolation: entry.colony.chemicalResidueViolation === true,
          })
        : { grade: entry.honeyGrade };
    const prior = entry.buyerStanding;
    const standing =
      prior === undefined
        ? buyerStanding({
            deliveredContracts: 0,
            missedContracts: 0,
            residueViolations:
              entry.colony.chemicalResidueViolation === true ? 1 : 0,
            yearsTrading: 1,
          })
        : { score: prior.score, band: prior.band };
    return {
      colonyId: entry.colony.id,
      honeyGrade: grade.grade,
      honeyMoisturePct: entry.honeyMoisturePct ?? null,
      honeyFloralPurityPct: entry.honeyFloralPurityPct ?? null,
      buyerStanding: standing,
      extraction: extractionLabour({ honeyKg: entry.colony.honeyKg }),
      chainAudit: entry.chainAudit ?? [],
    };
  });
}

function runConfigReport(state: FarmState) {
  const provenance = runProvenanceFromState(state);
  return {
    configId: state.configId,
    difficulty: provenance.difficulty,
    observabilityLevel: provenance.observabilityLevel,
    perturbationProfile: provenance.perturbationProfile,
    runConfig: state.runConfig ?? null,
  };
}

function sharedMarketReport(state: FarmState) {
  const arena = state.competitors;
  const summary = competitorArenaSummary(arena);
  return {
    ...summary,
    day: arena?.lastUpdateDay ?? state.clock.day,
    yearIndex: arena?.lastUpdateYearIndex ?? state.clock.yearIndex,
    competitors: publicCompetitorRows(arena),
  };
}

function elevatorSlotReport(state: FarmState, day?: number) {
  const slots = (state.competitors?.elevatorSlots ?? []).filter(
    (slot) => day === undefined || slot.day === day,
  );
  const capacityUnits = slots.reduce(
    (total, slot) => total + slot.capacityUnits,
    0,
  );
  const bookedUnits = slots.reduce(
    (total, slot) => total + slot.bookedUnits,
    0,
  );
  return {
    sharedMarketId: state.competitors?.sharedMarketId ?? null,
    slots,
    capacityUnits,
    bookedUnits,
    availableUnits: Math.max(0, capacityUnits - bookedUnits),
  };
}

function invokeE2(
  name: string,
  state: FarmState,
  args: unknown,
  context?: Parameters<typeof manageLivestock>[2],
) {
  const input = asRecord(args);
  if (name === 'get_herd_status') {
    const herdId = stringArgAny(input, 'herdId', 'herd_id');
    return {
      state,
      code: 'OK',
      data: { herds: herdStatus(state, herdId) },
    };
  }
  if (name === 'get_livestock_movements') {
    const herdId = stringArgAny(input, 'herdId', 'herd_id');
    return {
      state,
      code: 'OK',
      data: {
        herds: state.livestock
          .filter((herd) => herdId.length === 0 || herd.id === herdId)
          .map(movementReport),
      },
    };
  }
  if (name === 'give_colostrum') {
    return manageLivestock(state, { ...input, action: 'colostrum' }, context);
  }
  if (name === 'get_apiary_quality') {
    const colonyId = stringArgAny(input, 'colonyId', 'colony_id');
    return {
      state,
      code: 'OK',
      data: { colonies: apiaryQuality(state, colonyId) },
    };
  }
  if (name === 'get_chain_audit') {
    return { state, code: 'OK', data: chainAuditReport(state) };
  }
  if (name === 'get_run_config') {
    return { state, code: 'OK', data: runConfigReport(state) };
  }
  if (name === 'get_shared_market') {
    return { state, code: 'OK', data: sharedMarketReport(state) };
  }
  if (name === 'get_elevator_slots') {
    const dayValue = input.day ?? input.dayIndex;
    const day =
      typeof dayValue === 'number' && Number.isFinite(dayValue)
        ? Math.floor(dayValue)
        : undefined;
    return { state, code: 'OK', data: elevatorSlotReport(state, day) };
  }
  return manageBees(state, args, context);
}

export const foundationToolEntries: readonly OrderedToolDefinition[] =
  PLACEHOLDER_TOOLS.map((entry) => ({
    order: entry.order,
    tool: {
      name: entry.name,
      domain: entry.domain,
      action: entry.action,
      phase: '*',
      description: entry.description,
      invoke: (state: FarmState, args: unknown, context) =>
        [
          'get_herd_status',
          'get_livestock_movements',
          'give_colostrum',
          'get_apiary_quality',
          'get_chain_audit',
          'get_run_config',
          'get_shared_market',
          'get_elevator_slots',
        ].includes(entry.name)
          ? invokeE2(entry.name, state, args, context)
          : {
              state,
              code: 'NOT_IMPLEMENTED',
              data: { placeholder: entry.domain },
            },
    },
  }));

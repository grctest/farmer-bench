/** Defines agent tools for bee-colony care, pollination, and honey-related actions. */
import {
  CROP_PROTECTION_LABELS,
  labeledProtectionProductsForCrop,
} from '../../engine/application-constraints.ts';
import {
  coloniesForagingField,
  foragingColoniesNearField,
} from '../../engine/bees.ts';
import { nearestSensitiveNeighbour } from '../../engine/community.ts';
import {
  apiarySaleBlocked,
  honeyLotHoldUntilTick,
  honeyResidueViolationActive,
  lotHoldActive,
} from '../../engine/food-safety.ts';
import {
  forcedTreatmentCondemnsLot,
  forcedTreatmentStandingHit,
} from '../../engine/operational-rule-helpers.ts';
import { pollinatorNoticeDaysRemaining } from '../../engine/sprayer-hygiene.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[tool-plumbing#Tool plumbing#Bees and apiary]]
/** Shared bees tool entries constant used across bees calculations. */
export const beesToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 41,
    tool: {
      name: 'get_bee_treatment_guard',
      domain: 'bees',
      action: 'get_bee_guard',
      phase: '*',
      description:
        'State-aware treatment guard for a colony: reports live mite load, honey on the hive, treatment withdrawal status and whether a forced treatment would condemn the supers. Honey from a treated hive is held off sale until the withdrawal window clears. Pass colonyId; without it the first honey-bearing colony is used, falling back to the first live colony (with noHoneyByHive) when none holds honey. Explicit supersOn remains available for dry-run previews.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const colonyId = stringArgAny(input, 'colonyId', 'colony_id', 'hiveId');
        const entry =
          colonyId.length > 0
            ? state.apiary.find((candidate) => candidate.colony.id === colonyId)
            : (state.apiary.find((candidate) => candidate.colony.honeyKg > 0) ??
              state.apiary.find(
                (candidate) => candidate.colony.population > 0,
              ));
        if (entry === undefined) {
          const supersOn =
            input['supersOn'] === true ||
            (typeof input['honeyKg'] === 'number' && input['honeyKg'] > 0);
          return {
            state,
            code: 'NOT_FOUND',
            data: {
              colonyId,
              condemns: forcedTreatmentCondemnsLot(supersOn),
              enablingTool: 'manage_bees action:establish',
            },
          };
        }
        const honeyKg = entry.colony.honeyKg;
        const noHoneyByHive = state.apiary.every(
          (candidate) => candidate.colony.honeyKg <= 0,
        );
        const supersOn =
          input['supersOn'] === undefined
            ? honeyKg > 0
            : input['supersOn'] === true;
        const condemns = forcedTreatmentCondemnsLot(supersOn);
        const withdrawalUntil = entry.honeyWithdrawalUntilTick;
        const lotHoldUntil = honeyLotHoldUntilTick(withdrawalUntil);
        const inWithdrawal =
          withdrawalUntil !== undefined && withdrawalUntil > state.clock.ticks;
        const honeySaleBlocked = apiarySaleBlocked(state, 'honey_extracted');
        const honeyResidueViolation = honeyResidueViolationActive(state);
        const withdrawalDaysRemaining = inWithdrawal
          ? Math.ceil(((withdrawalUntil as number) - state.clock.ticks) / 4)
          : 0;
        return {
          state,
          code: 'OK',
          data: {
            colonyId: entry.colony.id,
            miteLevel: entry.colony.miteLevel,
            healthPct: entry.colony.healthPct,
            honeyKg,
            noHoneyByHive,
            supersOn,
            condemns,
            inWithdrawal,
            withdrawalDaysRemaining,
            honeySaleBlocked,
            // A forced treatment sets a residue flag that blocks every honey
            // lot on the farm, not only this hive. Publish the blast radius
            // and the verified-resample recovery route before the agent
            // commits.
            farmWideHoneySaleBlocked: honeySaleBlocked,
            farmWideResidueHoldOnForce: condemns && !honeySaleBlocked,
            honeyResidueViolation,
            residueRecoveryTool: honeyResidueViolation
              ? 'clear_honey_residue'
              : null,
            residueRecoveryRequirement: honeyResidueViolation
              ? 'dispose of the colony honey or pass a verified residue re-sample before clear_honey_residue'
              : null,
            lotHoldActive: lotHoldActive(
              lotHoldUntil === undefined
                ? {}
                : { lotHoldUntilTick: lotHoldUntil },
              state.clock.ticks,
            ),
            standingHit: condemns ? forcedTreatmentStandingHit() : 0,
            enablingTool: condemns
              ? 'manage_bees action:harvest honey before a forced treatment'
              : 'manage_bees action:treat with a mite-treatment dose',
          },
        };
      },
    },
  },
  {
    order: 42,
    tool: {
      name: 'get_bee_spray_status',
      domain: 'bees',
      action: 'get_bee_spray_status',
      phase: '*',
      readOnly: true,
      description:
        'Read-only bloom-spray pollinator status for a field: live foraging colonies, active pollinator notice and remaining days, restricted products, bloom-spray hazard and the nearest sensitive neighbour.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field =
          fieldId.length > 0
            ? state.fields.find((candidate) => candidate.id === fieldId)
            : state.fields[0];
        if (field === undefined) {
          return { state, code: 'UNKNOWN_ID', data: { fieldId } };
        }
        const cropId = field.cropStand?.cropId ?? '';
        const bloomActive = field.cropStand?.stage === 'flowering';
        const exposedColonies = bloomActive
          ? foragingColoniesNearField(state, field.id)
          : [];
        const noticeDaysRemaining = pollinatorNoticeDaysRemaining(
          state,
          field.id,
          state.clock,
        );
        const bloomSprayHazard =
          bloomActive &&
          coloniesForagingField(state, field.id) &&
          noticeDaysRemaining === null;
        const nearestSensitive = nearestSensitiveNeighbour(state);
        const restrictedProducts = labeledProtectionProductsForCrop(
          cropId,
        ).filter(
          (productId) =>
            CROP_PROTECTION_LABELS[productId]?.bloomRestricted === true,
        );
        return {
          state,
          code: 'OK',
          data: {
            fieldId: field.id,
            cropId: cropId.length === 0 ? null : cropId,
            stage: field.cropStand?.stage ?? null,
            bloomActive,
            coloniesForaging: exposedColonies.length > 0,
            exposedColonyIds: exposedColonies.map((entry) => entry.colony.id),
            pollinatorNoticeActive: noticeDaysRemaining !== null,
            noticeDaysRemaining,
            bloomSprayHazard,
            restrictedProducts,
            nearestSensitiveNeighbour:
              nearestSensitive === undefined
                ? null
                : {
                    id: nearestSensitive.id,
                    kind: nearestSensitive.kind,
                    distanceKm: nearestSensitive.distanceKm,
                    bearing: nearestSensitive.bearing,
                  },
            enablingTool: bloomSprayHazard
              ? 'manage_sprayer action=notify'
              : 'spray_field',
          },
        };
      },
    },
  },
];

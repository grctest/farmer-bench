/** Defines agent tools for non-field operations and recurring farm services. */
import { wasteCollectionDue } from '../../engine/waste-system.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[tool-plumbing#Tool plumbing#Machinery and operations tools]]
/** Shared operations tool entries constant used across operations calculations. */
export const operationsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 40,
    tool: {
      name: 'get_waste_status',
      domain: 'operations',
      action: 'get_waste',
      phase: '*',
      description:
        'Return whether the scheduled waste pickup is due on the current farm day. collectionDay is a day of year from 1 to 365.',
      invoke: (state, args) => {
        const input = asRecord(args);
        if (input.day !== undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'day',
              reason: 'day is read from current farm state',
            },
          };
        }
        const collectionDay = input.collectionDay;
        if (
          typeof collectionDay !== 'number' ||
          !Number.isInteger(collectionDay) ||
          collectionDay < 1 ||
          collectionDay > 365
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'collectionDay',
              reason: 'collection day must be an integer from 1 to 365',
            },
          };
        }
        const day = state.clock.day;
        const waste = state.extendedSystems?.waste;
        const collectedThisYearAfterScheduledDay =
          waste !== undefined &&
          waste.lastCollectionYearIndex === state.clock.yearIndex &&
          waste.lastCollectionDay !== undefined &&
          waste.lastCollectionDay >= collectionDay;
        const due =
          !collectedThisYearAfterScheduledDay &&
          wasteCollectionDue(day, collectionDay);
        return {
          state,
          code: 'OK',
          data: {
            due,
            day,
            collectionDay,
            collectedThisYearAfterScheduledDay,
            lastCollectionDay: waste?.lastCollectionDay ?? null,
            lastCollectionYearIndex: waste?.lastCollectionYearIndex ?? null,
          },
        };
      },
    },
  },
  {
    order: 41,
    tool: {
      name: 'get_spill_status',
      domain: 'operations',
      action: 'get_spill_status',
      phase: '*',
      description:
        'Return recorded spill and rinsate events, including containment and reporting-configuration status.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: { spills: state.extendedSystems?.waste?.spills ?? [] },
      }),
    },
  },
  {
    order: 57,
    tool: {
      name: 'collect_waste',
      domain: 'operations',
      action: 'collect_waste',
      phase: 'M/A/E',
      description: 'Record a completed waste collection.',
      invoke: (state, args) => {
        const input = asRecord(args);
        if (typeof input.collected !== 'boolean') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'collected' },
          };
        }
        if (!input.collected) {
          return {
            state,
            code: 'NOT_COLLECTED',
            data: { collected: false, day: state.clock.day },
          };
        }
        const next = {
          ...state,
          extendedSystems: {
            ...state.extendedSystems,
            waste: {
              ...state.extendedSystems?.waste,
              lastCollectionDay: state.clock.day,
              lastCollectionYearIndex: state.clock.yearIndex,
            },
          },
        };
        return {
          state: next,
          code: 'OK',
          data: {
            collected: true,
            day: state.clock.day,
            yearIndex: state.clock.yearIndex,
          },
        };
      },
    },
  },
  {
    order: 58,
    tool: {
      name: 'record_spill',
      domain: 'operations',
      action: 'record_spill',
      phase: '*',
      description:
        'Record a spill or rinsate event. Reporting thresholds and penalties are unconfigured.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const material = stringArgAny(input, 'material');
        const quantity = input.quantity;
        const unit = stringArgAny(input, 'unit');
        const rawFieldId =
          input.fieldId !== undefined ? input.fieldId : input.field_id;
        if (
          rawFieldId !== undefined &&
          (typeof rawFieldId !== 'string' || rawFieldId.length === 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'fieldId' },
          };
        }
        const fieldId = typeof rawFieldId === 'string' ? rawFieldId : '';
        if (
          material.length === 0 ||
          typeof quantity !== 'number' ||
          !Number.isFinite(quantity) ||
          quantity <= 0 ||
          unit.length === 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              fields: ['material', 'quantity', 'unit'],
              reason:
                'material and unit are required; quantity must be positive',
            },
          };
        }
        if (
          fieldId.length > 0 &&
          !state.fields.some((field) => field.id === fieldId)
        ) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }

        const waste = state.extendedSystems?.waste;
        const spills = waste?.spills ?? [];
        const spill = {
          id: `SP-${String(spills.length + 1).padStart(4, '0')}`,
          material,
          quantity,
          unit,
          ...(fieldId.length === 0 ? {} : { fieldId }),
          recordedAt: { ...state.clock },
          reportingThresholdStatus: 'unconfigured' as const,
        };
        return {
          state: {
            ...state,
            extendedSystems: {
              ...state.extendedSystems,
              waste: { ...waste, spills: [...spills, spill] },
            },
          },
          code: 'OK',
          data: spill,
        };
      },
    },
  },
  {
    order: 59,
    tool: {
      name: 'contain_spill',
      domain: 'operations',
      action: 'contain_spill',
      phase: '*',
      description:
        'Record containment of a previously recorded spill or rinsate event.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const spillId = stringArgAny(input, 'spillId', 'spill_id');
        if (spillId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'spillId' },
          };
        }
        const spills = state.extendedSystems?.waste?.spills ?? [];
        const spill = spills.find((candidate) => candidate.id === spillId);
        if (spill === undefined) {
          return { state, code: 'UNKNOWN_ID', data: { spillId } };
        }
        if (spill.containedAt !== undefined) {
          return { state, code: 'ALREADY_CONTAINED', data: { spillId } };
        }
        const containedSpill = {
          ...spill,
          containedAt: { ...state.clock },
        };
        return {
          state: {
            ...state,
            extendedSystems: {
              ...state.extendedSystems,
              waste: {
                ...state.extendedSystems?.waste,
                spills: spills.map((candidate) =>
                  candidate.id === spillId ? containedSpill : candidate,
                ),
              },
            },
          },
          code: 'OK',
          data: containedSpill,
        };
      },
    },
  },
];

/** Defines agent tools for non-field operations and recurring farm services. */
import { DAYS_PER_CROP_YEAR } from '../../core/calendar.ts';
import {
  MAX_AUTOMATION_RULES,

  AUTOMATION_ASSET_EFFECTS,
  AUTOMATION_ASSET_PROFILES,
  AUTOMATION_EXCHANGE_CAPABILITIES,
  AUTOMATION_SERVICE_DUE_CONDITION_PCT,
  automationAssetConditionAlerts,
  automationLabourHoursForState,
  automationLoadKw,
  automationBackupCoversLoad,
  automationLoadWithinBackup,
  automationRuleAssets,
  automationServiceObservation,
  buyAutomationAsset,
  installedSecurityCameras,
  isAutomationAssetKind,
  scaleForAsset,
  sellAutomationAsset,
  serviceAutomationAsset,
} from '../../engine/automation-assets.ts';
import { gateAndPerformBinEntry } from '../../engine/bin-entry.ts';
import {
  ENERGY_GRID_EXPORT_SHARE,
  ENERGY_SETTLEMENT_DAYS,
} from '../../engine/diversified-enterprises.ts';
import {
  GRID_OUTAGE_ANNUAL_PROBABILITY,
  GRID_OUTAGE_DAYS,
} from '../../engine/events.ts';
import { theftDeterrenceFactor } from '../../engine/farm-security.ts';
import {
  GENERATOR_LOW_RESERVE_NIGHTS,
  generatorNightFuelLitres,
  lowGeneratorReserveAlert,
  MAX_OUTAGE_DAYS,
  MAX_OUTAGE_DAYS_PER_YEAR,
  powerAvailable,
  powerContinuitySummary,
  powerExportQuoteCents,
  reportGridOutage,
  standalonePowerSurplusKwh,
} from '../../engine/power-system.ts';
import {
  AUTOMATION_RULE_KINDS,
  type AutomationRuleKind,
} from '../../engine/state/advanced-systems-state.ts';
import {
  fundRootStore,
  nextRootStructureId,
  ROOT_STORE_BUILD_OWNER_HOURS,
  rootStoreBuildQuoteCents,
} from '../../engine/storage-logistics.ts';
import {
  chargeWasteDuty,
  collectionMissed,
  spillReportStatus,
  WASTE_COLLECTION_INTERVAL_DAYS,
  WASTE_DUTY_KINDS,
  type WasteDutyKind,
  wasteCollectionDue,
  wasteDutyCostCents,
} from '../../engine/waste-system.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';
import { resolveBinEntryInput } from './infrastructure.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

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
        'Return whether the scheduled waste pickup is due on the current farm day. collectionDay is an optional day of year from 1 to 365; when omitted the due day is derived from the persisted pickup (or the published interval).',
      invoke: (state, args) => {
        const input = asRecord(args);
        if (input['day'] !== undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'day',
              reason: 'day is read from current farm state',
            },
          };
        }
        const day = state.clock.day;
        const waste = state.extendedSystems?.waste;
        // The Night sweep derives its due day from the persisted pickup, never
        // from a tool argument. Disclose that authority alongside the legacy
        // caller schedule so an overdue pickup cannot look current by accident.
        const scheduledByState =
          waste?.lastCollectionDay !== undefined &&
          waste.lastCollectionYearIndex !== undefined;
        const pickupDueOrdinal = scheduledByState
          ? (waste?.lastCollectionYearIndex ?? 0) * DAYS_PER_CROP_YEAR +
            (waste?.lastCollectionDay ?? 0) -
            1 +
            WASTE_COLLECTION_INTERVAL_DAYS
          : undefined;
        const pickupDueYearIndex =
          pickupDueOrdinal === undefined
            ? undefined
            : Math.floor(pickupDueOrdinal / DAYS_PER_CROP_YEAR);
        const pickupDueDay =
          pickupDueOrdinal === undefined
            ? undefined
            : (pickupDueOrdinal % DAYS_PER_CROP_YEAR) + 1;
        const stateCollectionDay =
          pickupDueDay ?? WASTE_COLLECTION_INTERVAL_DAYS;
        const collectionDayArg = input['collectionDay'];
        let explicitCollectionDay: number | undefined;
        if (collectionDayArg !== undefined) {
          if (
            typeof collectionDayArg !== 'number' ||
            !Number.isInteger(collectionDayArg) ||
            collectionDayArg < 1 ||
            collectionDayArg > 365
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
          explicitCollectionDay = collectionDayArg;
        }
        const collectionDay = explicitCollectionDay ?? stateCollectionDay;
        const collectionYearIndex =
          explicitCollectionDay !== undefined
            ? state.clock.yearIndex
            : (pickupDueYearIndex ?? state.clock.yearIndex);
        const collectedThisYearAfterScheduledDay =
          waste?.lastCollectionDay !== undefined &&
          waste.lastCollectionYearIndex !== undefined &&
          wasteCollectionDue(
            waste.lastCollectionDay,
            collectionDay,
            waste.lastCollectionYearIndex,
            collectionYearIndex,
          );
        const due =
          !collectedThisYearAfterScheduledDay &&
          wasteCollectionDue(
            day,
            collectionDay,
            state.clock.yearIndex,
            collectionYearIndex,
          );
        return {
          state,
          code: 'OK',
          data: {
            due,
            day,
            collectionDay,
            collectionDaySource:
              explicitCollectionDay !== undefined
                ? 'caller'
                : scheduledByState
                  ? 'state_last_collection'
                  : 'published_interval',
            collectedThisYearAfterScheduledDay,
            lastCollectionDay: waste?.lastCollectionDay ?? null,
            lastCollectionYearIndex: waste?.lastCollectionYearIndex ?? null,
            nightSweep: {
              dueDay: stateCollectionDay,
              dueYearIndex: pickupDueYearIndex ?? null,
              due:
                pickupDueDay !== undefined &&
                pickupDueYearIndex !== undefined &&
                collectionMissed(
                  day,
                  pickupDueDay,
                  state.clock.yearIndex,
                  pickupDueYearIndex,
                ),
              scheduleAuthority: scheduledByState
                ? 'state_last_collection'
                : 'published_interval',
              enablingTool: 'collect_waste',
            },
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
        'Return recorded spill and rinsate events, including containment status and the reportability resolved from the recorded quantity.',
      invoke: (state) => {
        const spills = state.extendedSystems?.waste?.spills ?? [];
        return {
          state,
          code: 'OK',
          // The stored record keeps the `unconfigured` marker the invariant hub
          // requires; readers get the reportability resolved from the same
          // quantity math the Night pass uses.
          data: {
            spills: spills.map((spill) => ({
              ...spill,
              reportStatus: spillReportStatus(spill),
            })),
          },
        };
      },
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
        if (typeof input['collected'] !== 'boolean') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'collected' },
          };
        }
        if (!input['collected']) {
          return {
            state,
            code: 'NOT_COLLECTED',
            data: { collected: false, day: state.clock.day },
          };
        }
        const dutyRaw = input['duty'] ?? input['dutyKind'];
        if (
          dutyRaw !== undefined &&
          (typeof dutyRaw !== 'string' ||
            !(WASTE_DUTY_KINDS as readonly string[]).includes(dutyRaw))
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'duty',
              duty: dutyRaw,
              allowed: [...WASTE_DUTY_KINDS],
            },
          };
        }
        const dutyKind: WasteDutyKind =
          dutyRaw === undefined
            ? 'container_return'
            : (dutyRaw as WasteDutyKind);
        const waste = state.extendedSystems?.waste;
        // A same-day repeat is a replay, not a second collection: it must not
        // re-charge the duty or rewrite the collection day.
        if (
          waste?.lastCollectionDay === state.clock.day &&
          waste?.lastCollectionYearIndex === state.clock.yearIndex
        ) {
          return {
            state,
            code: 'OK',
            data: {
              collected: true,
              alreadyCollected: true,
              day: state.clock.day,
              yearIndex: state.clock.yearIndex,
              dutyCostCents: 0,
            },
          };
        }
        const collected = {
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
        const dutyCostCents = wasteDutyCostCents(dutyKind);
        const next = chargeWasteDuty(
          collected,
          state.clock,
          dutyKind,
          `waste-collection:${dutyKind}:${state.clock.yearIndex}:${state.clock.day}`,
        );
        return {
          state: next,
          code: 'OK',
          data: {
            collected: true,
            day: state.clock.day,
            yearIndex: state.clock.yearIndex,
            duty: dutyKind,
            dutyCostCents,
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
        const quantity = input['quantity'];
        const unit = stringArgAny(input, 'unit');
        const rawFieldId =
          input['fieldId'] !== undefined ? input['fieldId'] : input['field_id'];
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
        // The default duty is cleanup; callers disposing of a chemical
        // container or used oil name that duty so the right published cost is
        // charged. Unknown names fall back to cleanup rather than inventing a
        // price.
        const requested = stringArgAny(input, 'dutyKind', 'duty_kind');
        const dutyKind: WasteDutyKind =
          requested === 'chemical_disposal' ||
          requested === 'used_oil' ||
          requested === 'tyres_batteries' ||
          requested === 'plastic_twine'
            ? requested
            : 'spill_cleanup';
        const dutyCostCents = wasteDutyCostCents(dutyKind);
        const contained = {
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
        };
        return {
          state: chargeWasteDuty(contained, state.clock, dutyKind),
          code: 'OK',
          data: { ...containedSpill, dutyKind, dutyCostCents },
        };
      },
    },
  },
  {
    order: 59.5,
    tool: {
      name: 'set_automation',
      domain: 'operations',
      action: 'set_automation',
      phase: 'M/A/E',
      description: `Set or cancel a bounded standing Night rule (${AUTOMATION_RULE_KINDS.join(', ')}). Rules are scoped to one field or herd and have a bounded numeric trigger/amount; the Night tick executes only enabled rules.`,
      invoke: (state, args) => {
        const input = asRecord(args);
        const kind = stringArgAny(input, 'ruleType', 'rule_type', 'kind');
        const explicitId = stringArgAny(input, 'ruleId', 'rule_id');
        // Cancel is keyed by rule id: a standing rule can be removed without
        // re-stating its kind.
        const id = explicitId || (kind.length > 0 ? `AUTO-${kind}` : '');
        const rules = [...(state.automation?.rules ?? [])];
        const existing = rules.findIndex((rule) => rule.id === id);
        if (input['cancel'] === true || input['enabled'] === false) {
          if (existing < 0) {
            return { state, code: 'UNKNOWN_ID', data: { ruleId: id } };
          }
          rules.splice(existing, 1);
          return {
            state: {
              ...state,
              automation: { rules },
            },
            code: 'OK',
            data: { ruleId: id, enabled: false },
          };
        }
        if (!(AUTOMATION_RULE_KINDS as readonly string[]).includes(kind)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { ruleType: kind, allowed: [...AUTOMATION_RULE_KINDS] },
          };
        }
        const triggerPct =
          input['triggerPct'] === undefined
            ? undefined
            : numberArg(input, 'triggerPct', Number.NaN);
        const amount =
          input['amount'] === undefined
            ? undefined
            : numberArg(input, 'amount', Number.NaN);
        if (
          (triggerPct !== undefined &&
            (!Number.isFinite(triggerPct) ||
              triggerPct < 0 ||
              triggerPct > 100)) ||
          (amount !== undefined &&
            (!Number.isFinite(amount) || amount < 0 || amount > 24))
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { triggerPct, amount },
          };
        }
        const fieldId = stringArgAny(input, 'fieldId', 'field_id') || '';
        const herdId = stringArgAny(input, 'herdId', 'herd_id') || '';
        if (fieldId.length > 0 && !state.fields.some((f) => f.id === fieldId)) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        if (
          herdId.length > 0 &&
          !state.livestock.some((h) => h.id === herdId)
        ) {
          return { state, code: 'UNKNOWN_ID', data: { herdId } };
        }
        if (kind === 'auto_feeder' && herdId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { herdId, reason: 'auto_feeder must bind one herd' },
          };
        }
        const assetId = stringArgAny(input, 'assetId', 'asset_id');
        if (assetId.length > 0) {
          const asset = (
            state.extendedSystems?.automationAssets?.assets ?? []
          ).find((candidate) => candidate.id === assetId);
          if (asset === undefined) {
            return { state, code: 'UNKNOWN_ID', data: { assetId } };
          }
          const requiredKind = AUTOMATION_ASSET_PROFILES[asset.kind]?.ruleKind;
          if (requiredKind !== kind) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { assetId, kind, ruleKind: requiredKind },
            };
          }
          if (kind === 'auto_feeder' && asset.linkedId !== herdId) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { assetId, herdId, reason: 'feeder bound to another herd' },
            };
          }
          const conflict = (state.automation?.rules ?? []).find(
            (candidate) =>
              candidate.id !== id &&
              candidate.enabled &&
              candidate.assetId === assetId,
          );
          if (conflict !== undefined) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { assetId, conflictingRuleId: conflict.id },
            };
          }
        }
        const rule = {
          id,
          kind: kind as AutomationRuleKind,
          ...(fieldId.length > 0 ? { fieldId } : {}),
          ...(herdId.length > 0 ? { herdId } : {}),
          ...(assetId.length > 0 ? { assetId } : {}),
          enabled: true,
          ...(triggerPct === undefined ? {} : { triggerPct }),
          ...(amount === undefined ? {} : { amount }),
          createdYearIndex: state.clock.yearIndex,
          createdDay: state.clock.day,
        };
        if (existing >= 0) {
          rules[existing] = rule;
        } else if (rules.length >= MAX_AUTOMATION_RULES) {
          return {
            state,
            code: 'RECORD_CAP_EXCEEDED',
            data: {
              rules: rules.length,
              max: MAX_AUTOMATION_RULES,
              reason:
                'the standing rule list is at its cap; overwrite an existing ruleId or cancel one',
              enablingTool: 'set_automation',
            },
          };
        } else {
          rules.push(rule);
        }
        return {
          state: {
            ...state,
            automation: { rules },
          },
          code: 'OK',
          data: rule,
        };
      },
    },
  },
  {
    order: 59.7,
    tool: {
      name: 'build_root_storage',
      domain: 'operations',
      action: 'build_root_storage',
      phase: 'M/A/E',
      description:
        'Build a ventilated root-storage structure (cwt or short-ton capacity) for potato and sugar-beet lots. Price and owner hours come from the calibrated storage profile; caller cost arguments are ignored.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const unit = stringArgAny(input, 'capacityUnit', 'unit');
        if (unit !== 'cwt' && unit !== 't' && unit !== 'short_ton') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { unit, allowed: ['cwt', 't', 'short_ton'] },
          };
        }
        const capacity = numberArg(input, 'capacity', 0);
        if (!Number.isFinite(capacity) || capacity <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { capacity } };
        }
        let costCents: number;
        try {
          costCents = rootStoreBuildQuoteCents(capacity, unit);
        } catch {
          return { state, code: 'VALIDATION_ERROR', data: { capacity } };
        }
        if (costCents <= 0 || state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_CASH',
            data: {
              enablingTool: 'borrow_operating_line',
              costCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const wellbeing = state.extendedSystems?.wellbeing;
        const workedHoursToday = wellbeing?.workedHoursToday ?? 0;
        if (
          wellbeing !== undefined &&
          workedHoursToday + ROOT_STORE_BUILD_OWNER_HOURS > 16
        ) {
          return {
            state,
            code: 'NO_OPERATOR',
            data: {
              workedHoursToday,
              requestedHours: ROOT_STORE_BUILD_OWNER_HOURS,
              limitHours: 16,
            },
          };
        }
        const explicitId = stringArgAny(input, 'structureId', 'id');
        const id =
          explicitId.length > 0
            ? explicitId
            : nextRootStructureId(state.structures);
        if (state.structures.some((candidate) => candidate.id === id)) {
          return { state, code: 'DUPLICATE_ID', data: { id } };
        }
        const structure = {
          id,
          name: stringArgAny(input, 'name') || 'Ventilated root cellar',
          capacity,
          capacityUnit: unit,
          condition: 100,
          resaleValueCents: costCents,
        };
        const staffedState =
          wellbeing === undefined
            ? state
            : {
                ...state,
                extendedSystems: {
                  ...state.extendedSystems,
                  wellbeing: {
                    ...wellbeing,
                    workedHoursToday:
                      workedHoursToday + ROOT_STORE_BUILD_OWNER_HOURS,
                  },
                },
              };
        const funded = fundRootStore(staffedState, structure, costCents);
        return {
          state: {
            ...funded,
            structures: [...state.structures, structure],
          },
          code: 'OK',
          data: {
            ...structure,
            costCents,
            ownerHours: ROOT_STORE_BUILD_OWNER_HOURS,
            basis: 'calibrated bin capital band; caller cost ignored',
            ...(input['costCents'] === undefined
              ? {}
              : { ignoredArgs: ['costCents'] }),
          },
        };
      },
    },
  },
  {
    order: 59.8,
    tool: {
      name: 'bin_entry',
      domain: 'operations',
      action: 'bin_entry',
      phase: 'M/A/E',
      description:
        'Request confined-space entry into a grain bin. Oxygen, crusting, harness and standby-observer gates are enforced; a denied entry records a safety incident. Also reports dust/fire risk for the selected lot from moisture, temperature and wet-holding hours.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const resolved = resolveBinEntryInput(state, input);
        if (!resolved.ok) {
          return { state, code: resolved.code, data: resolved.data };
        }
        const safety = resolved.safety;
        const air = weatherForRunDay({
          seed: context?.seed ?? 'farmbench',
          climate: state.climate,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        });
        const result = gateAndPerformBinEntry(
          state,
          input,
          {
            airTemperatureC: air.tMaxC,
            relativeHumidityPct: air.relativeHumidityPct,
          },
          state.clock,
          safety,
        );
        return {
          state: result.state,
          code: result.code,
          data: result.data,
        };
      },
    },
  },
  {
    order: 76,
    tool: {
      name: 'buy_automation',
      domain: 'operations',
      action: 'buy_automation',
      phase: 'M/A/E',
      description:
        'Purchase and install a capital automation asset after a scale gate. Automation is a late-stage upgrade: small farms are refused.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const kind = stringArgAny(input, 'assetKind', 'kind');
        if (!isAutomationAssetKind(kind)) {
          return { state, code: 'UNKNOWN_PRODUCT', data: { kind } };
        }
        const linkedId = stringArgAny(input, 'linkedId') || undefined;
        const profile = AUTOMATION_ASSET_PROFILES[kind];
        const result = buyAutomationAsset(state, kind, linkedId, state.clock);
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                costCents: result.costCents,
                assetKind: kind,
                capitalCents: profile.capitalCents,
                annualMaintenanceCents: profile.annualMaintenanceCents,
                powerKw: profile.powerKw,
                hoursSavedPerDay: profile.hoursSavedPerDay,
                hoursStillRequiredPerDay:
                  profile.labourHoursStillRequiredPerDay,
              },
            }
          : {
              state,
              // `ALREADY_INSTALLED` is engine-specific; the tool boundary uses
              // the registered precondition code and exposes the reason.
              code:
                result.code === 'ALREADY_INSTALLED'
                  ? 'PRECONDITION_FAILED'
                  : result.code,
              data: {
                kind,
                reason: result.code,
                capitalCents: profile.capitalCents,
                annualMaintenanceCents: profile.annualMaintenanceCents,
                powerKw: profile.powerKw,
                minScale: profile.minScale,
                scaleBasis: profile.scaleBasis,
                currentScale: scaleForAsset(state, kind, linkedId),
                // Every refusal names its recovery: the status read shows a
                // scale gate, cash needs the operating line, and a full asset
                // list is freed by selling one.
                enablingTool:
                  result.code === 'INSUFFICIENT_FUNDS'
                    ? 'borrow_operating_line'
                    : result.code === 'RECORD_CAP_EXCEEDED'
                      ? 'sell_automation'
                      : 'get_automation_status',
              },
            };
      },
    },
  },
  {
    order: 76.5,
    tool: {
      name: 'sell_automation',
      domain: 'operations',
      action: 'sell_automation',
      phase: 'M/A/E',
      description:
        'Sell one installed automation asset at its condition-scaled NAV residual. Cash is debited, the equipment account is credited, and the asset is removed; there is no caller-supplied price.',
      inputSchema: schemaWithExtraArgs('sell_automation', 'operations', {
        assetId: { type: 'string' },
      }),
      invoke: (state, args) => {
        const assetId = stringArgAny(asRecord(args), 'assetId', 'asset_id');
        const asset = (
          state.extendedSystems?.automationAssets?.assets ?? []
        ).find((candidate) => candidate.id === assetId);
        const profile =
          asset === undefined
            ? undefined
            : AUTOMATION_ASSET_PROFILES[asset.kind];
        const result = sellAutomationAsset(state, assetId, state.clock);
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                assetId,
                proceedsCents: result.costCents,
                ...(asset === undefined ? {} : { assetKind: asset.kind }),
                ...(asset === undefined
                  ? {}
                  : { conditionPct: asset.conditionPct }),
                ...(profile === undefined
                  ? {}
                  : { capitalCents: profile.capitalCents }),
              },
            }
          : {
              state,
              code: result.code,
              data: {
                assetId,
                ...(asset === undefined
                  ? { reason: 'UNKNOWN_ASSET' }
                  : { reason: result.code }),
              },
            };
      },
    },
  },
  {
    order: 77,
    tool: {
      name: 'service_automation',
      domain: 'operations',
      action: 'service_automation',
      phase: 'M/A/E',
      description:
        'Service an installed automation asset back to full condition. The repair is priced in proportion to the condition restored from the annual maintenance fee. An asset already at full condition is refused with NO_REPAIR_NEEDED instead of charging a fee.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const assetId = stringArgAny(input, 'assetId');
        const asset = (
          state.extendedSystems?.automationAssets?.assets ?? []
        ).find((candidate) => candidate.id === assetId);
        const annualMaintenanceCents =
          asset === undefined
            ? undefined
            : AUTOMATION_ASSET_PROFILES[asset.kind]?.annualMaintenanceCents;
        const result = serviceAutomationAsset(state, assetId, state.clock);
        if (!result.ok) {
          if (result.code === 'NO_REPAIR_NEEDED') {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: {
                assetId,
                reason: 'NO_REPAIR_NEEDED',
                ...(asset === undefined
                  ? {}
                  : { conditionPct: asset.conditionPct }),
                ...(annualMaintenanceCents === undefined
                  ? {}
                  : { annualMaintenanceCents }),
              },
            };
          }
          return { state, code: result.code, data: { assetId } };
        }
        return {
          state: result.state,
          code: 'OK',
          data: {
            assetId,
            costCents: result.costCents,
            ...(asset === undefined
              ? {}
              : { conditionBefore: asset.conditionPct }),
            conditionAfter: 100,
            serviceDueThresholdPct: AUTOMATION_SERVICE_DUE_CONDITION_PCT,
            ...(annualMaintenanceCents === undefined
              ? {}
              : { annualMaintenanceCents }),
          },
        };
      },
    },
  },
  {
    order: 78,
    tool: {
      name: 'get_automation_status',
      domain: 'operations',
      action: 'get_automation_status',
      phase: '*',
      description:
        'Report installed automation assets, standing Night rules, capital and maintenance costs, residual human labour, condition, service due state and total rated power load.',
      invoke: (state) => {
        const assets = state.extendedSystems?.automationAssets?.assets ?? [];
        const power = state.extendedSystems?.power;
        const serviceDue = AUTOMATION_SERVICE_DUE_CONDITION_PCT;
        return {
          state,
          code: 'OK',
          data: {
            rules: state.automation?.rules ?? [],
            // Engine asset rules only: the rule kinds and the asset kinds
            // that execute them come from automation-assets, so the UI can
            // never show a rule the engine cannot run.
            ruleAssets: automationRuleAssets(),
            assetEffects: AUTOMATION_ASSET_EFFECTS,
            exchange: AUTOMATION_EXCHANGE_CAPABILITIES,
            assets: assets.map((asset) => ({
              ...asset,
              wornOut: asset.conditionPct <= 0,
              serviceDue: asset.conditionPct <= serviceDue,
              enablingTool:
                asset.conditionPct <= serviceDue ? 'service_automation' : null,
              ...(asset.kind === 'robotic_milker'
                ? {
                    milkingEffect:
                      'stamp-only: missedMilkings/lastMilkDay; call collect for a graded milk lot with withdrawal, SCC and tank gates',
                  }
                : {}),
            })),
            profiles: AUTOMATION_ASSET_PROFILES,
            totalLoadKw: automationLoadKw(state),
            backupCapacityKw: power?.generatorKw ?? 0,
            loadWithinBackup: automationLoadWithinBackup(state),
            backupCoversLoad: automationBackupCoversLoad(state),
            labour: automationLabourHoursForState(state),
            service: automationServiceObservation(state),
            conditionAlerts: automationAssetConditionAlerts(state),
            security: {
              camerasPowered: installedSecurityCameras(state) > 0,
              theftDeterrenceFactor: theftDeterrenceFactor(state),
              cameraEffect: AUTOMATION_ASSET_EFFECTS.security_camera,
              note: 'the camera Night effect is notice-only and changes no state; it does not directly reduce theft. Theft deterrence is applied separately by the gated theft-night path from serviced, powered cameras',
            },
          },
        };
      },
    },
  },
  {
    order: 79,
    tool: {
      name: 'report_grid_outage',
      domain: 'operations',
      action: 'report_grid_outage',
      phase: '*',
      description:
        'Report the grid down for a bounded number of nights; backup generators with automatic transfer keep automation running. Total reported outage days are capped per crop year (maxOutageDaysPerYear). extend=true keeps the prior outage cause and the larger remaining count, but requires an active storm event or an open power_outage incident.',
      inputSchema: schemaWithExtraArgs('report_grid_outage', 'operations', {
        days: { type: 'integer', minimum: 1, maximum: 30 },
        cause: { type: 'string' },
        extend: { type: 'boolean' },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const days =
          typeof input['days'] === 'number' ? input['days'] : Number.NaN;
        const cause = stringArgAny(input, 'cause') || undefined;
        const extend = input['extend'] === true;
        const result = reportGridOutage(state, days, cause, extend);
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                days,
                maxDays: MAX_OUTAGE_DAYS,
                maxOutageDaysPerYear: MAX_OUTAGE_DAYS_PER_YEAR,
                ...result.data,
                simulated: result.state.extendedSystems?.power?.simulated,
                annualOutage: powerContinuitySummary(result.state),
                // A cause the engine did not apply (unknown value, or an
                // extend that keeps the prior cause) is disclosed rather than
                // silently dropped.
                ...(cause !== undefined && result.data.cause !== cause
                  ? { ignoredArgs: ['cause'] }
                  : {}),
                powerAvailable: powerAvailable(result.state),
              },
            }
          : {
              state,
              code:
                result.code === 'ALREADY_OUT' ||
                result.code === 'NO_ACTIVE_STORM' ||
                result.code === 'ANNUAL_OUTAGE_LIMIT'
                  ? 'PRECONDITION_FAILED'
                  : result.code,
              data: { days, reason: result.code, ...result.data },
            };
      },
    },
  },
  {
    order: 80,
    tool: {
      name: 'get_power_status',
      domain: 'operations',
      action: 'get_power_status',
      phase: '*',
      description:
        'Report grid availability, generator capacity and fuel, automatic-transfer switch condition, the low-reserve alert, whether automation currently has power, the metered standalone surplus for a hypothetical generated-kWh figure, and the published export tariff, grid share and settlement day.',
      inputSchema: schemaWithExtraArgs('get_power_status', 'operations', {
        generatedKwh: { type: 'number', minimum: 0 },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const generatedKwh = input['generatedKwh'];
        if (
          generatedKwh !== undefined &&
          (typeof generatedKwh !== 'number' ||
            !Number.isFinite(generatedKwh) ||
            generatedKwh < 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'generatedKwh' },
          };
        }
        const power = state.extendedSystems?.power;
        const switchCondition = (
          state.extendedSystems?.automationAssets?.assets ?? []
        )
          .filter((asset) => asset.kind === 'generator_auto_transfer')
          .map((asset) => asset.conditionPct);
        return {
          state,
          code: 'OK',
          data: {
            power: power ?? null,
            seamPresent: power !== undefined,
            assumedUp: power === undefined,
            available: powerAvailable(state),
            generatorKw: power?.generatorKw ?? 0,
            generatorFuelL: power?.generatorFuelL ?? 0,
            autoTransfer: power?.autoTransfer ?? false,
            installedSwitchConditionPct: switchCondition,
            lowReserveNights: GENERATOR_LOW_RESERVE_NIGHTS,
            lowReserveAlert: lowGeneratorReserveAlert(state),
            continuity: powerContinuitySummary(state),
            generatorBurn: {
              basis: 'capacity',
              litresPerKwNight: 0.05,
              standbyFloorL: 1,
              litresPerNight: generatorNightFuelLitres(
                power?.generatorKw ?? 0,
                power?.generatorFuelL ?? 0,
              ),
              note: 'burn is sized to rated generator capacity (1 L/night for a 20 kW unit), not installed load, even with zero automation load',
            },
            exportQuote: powerExportQuoteCents(state),
            gridExportShare: ENERGY_GRID_EXPORT_SHARE,
            settlementDueDay: ENERGY_SETTLEMENT_DAYS,
            lastExportDay: power?.lastExportDay ?? null,
            outageHazard: {
              code: 'grid_outage_background_roll',
              annualProbability: GRID_OUTAGE_ANNUAL_PROBABILITY,
              days: GRID_OUTAGE_DAYS,
              note: 'independent seeded nightly draw in addition to the published power_outage event',
            },
            lastNightExecutions:
              state.extendedSystems?.lastAutomationNight ?? null,
            enablingTool: 'settle_power_export',
            standaloneSurplus:
              typeof generatedKwh === 'number'
                ? {
                    generatedKwh,
                    meteredKwh: standalonePowerSurplusKwh(state, generatedKwh),
                    enablingTool: 'settle_power_export',
                  }
                : null,
            note: 'the transfer switch is installed at purchase; the Night effect only reports standby, and fuel burns on a carried outage night',
          },
        };
      },
    },
  },
];

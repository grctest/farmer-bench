/** Defines agent tools for non-field operations and recurring farm services. */
import { errorMessage } from '../../core/errors.ts';
import { uniqueNoticeId } from '../../core/ids.ts';

import {
  AUTOMATION_ASSET_PROFILES,
  AUTOMATION_SERVICE_DUE_CONDITION_PCT,
  automationAssetConditionAlerts,
  automationLabourHoursForState,
  automationLoadKw,
  automationLoadWithinBackup,
  automationServiceObservation,
  buyAutomationAsset,
  installedSecurityCameras,
  isAutomationAssetKind,
  sellAutomationAsset,
  serviceAutomationAsset,
} from '../../engine/automation-assets.ts';
import {
  binDustFireRisk,
  recordBinEntry,
  resolveBinEntrySafety,
} from '../../engine/bin-entry.ts';
import {
  ENERGY_GRID_EXPORT_SHARE,
  ENERGY_SETTLEMENT_DAYS,
} from '../../engine/diversified-enterprises.ts';
import { binEntryAllowed } from '../../engine/drying.ts';
import {
  GRID_OUTAGE_ANNUAL_PROBABILITY,
  GRID_OUTAGE_DAYS,
} from '../../engine/events.ts';
import { theftDeterrenceFactor } from '../../engine/farm-security.ts';
import { resolveOwnerExposure } from '../../engine/owner-exposure.ts';
import {
  isRunOverByOwnerDeath,
  ownerLifecycleOf,
  recordOwnerDeath,
  retireOwner,
} from '../../engine/owner-lifecycle.ts';
import {
  GENERATOR_LOW_RESERVE_NIGHTS,
  lowGeneratorReserveAlert,
  powerAvailable,
  powerExportQuoteCents,
  reportGridOutage,
  standalonePowerSurplusKwh,
} from '../../engine/power-system.ts';
import { recordSafetyIncident } from '../../engine/safety.ts';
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
import { planSuccession } from '../../engine/succession.ts';
import {
  chargeWasteDuty,
  WASTE_COLLECTION_INTERVAL_DAYS,
  type WasteDutyKind,
  wasteCollectionDue,
  wasteDutyCostCents,
} from '../../engine/waste-system.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';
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
        'Return whether the scheduled waste pickup is due on the current farm day. collectionDay is a day of year from 1 to 365.',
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
        const collectionDay = input['collectionDay'];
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
        // The Night sweep derives its due day from the persisted pickup, never
        // from a tool argument. Disclose that authority alongside the legacy
        // caller schedule so an overdue pickup cannot look current by accident.
        const scheduledByState =
          waste?.lastCollectionYearIndex === state.clock.yearIndex &&
          waste.lastCollectionDay !== undefined;
        const stateCollectionDay = scheduledByState
          ? (waste?.lastCollectionDay ?? 0) + WASTE_COLLECTION_INTERVAL_DAYS
          : WASTE_COLLECTION_INTERVAL_DAYS;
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
            nightSweep: {
              dueDay: stateCollectionDay,
              due:
                waste?.lastCollectionDay !== undefined &&
                waste.lastCollectionYearIndex === state.clock.yearIndex
                  ? day >
                    waste.lastCollectionDay + WASTE_COLLECTION_INTERVAL_DAYS
                  : false,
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
        const dutyCostCents = wasteDutyCostCents('container_return');
        const next = chargeWasteDuty(
          collected,
          state.clock,
          'container_return',
        );
        return {
          state: next,
          code: 'OK',
          data: {
            collected: true,
            day: state.clock.day,
            yearIndex: state.clock.yearIndex,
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
      description:
        'Set or cancel a bounded standing Night rule (irrigation_timer, frost_heater, auto_feeder, security, overnight_work_continuation). Rules are scoped to one field or herd and have a bounded numeric trigger/amount; the Night tick executes only enabled rules.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const kind = stringArgAny(input, 'ruleType', 'rule_type', 'kind');
        if (!(AUTOMATION_RULE_KINDS as readonly string[]).includes(kind)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { ruleType: kind, allowed: [...AUTOMATION_RULE_KINDS] },
          };
        }
        const id = stringArgAny(input, 'ruleId', 'rule_id') || `AUTO-${kind}`;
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
        if (existing >= 0) rules[existing] = rule;
        else rules.push(rule);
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
            data: { costCents, cashCents: state.finance.cashCents },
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
      invoke: (state, args) => {
        const input = asRecord(args);
        // Same state-derived authority as manage_storage/enter_bin (GB-07):
        // caller-attested oxygen/harness/observer is ignored and disclosed.
        const safety = resolveBinEntrySafety(state, input);
        const gate = binEntryAllowed(
          safety.oxygenPct,
          safety.crustedGrain,
          safety.harnessUsed,
          safety.standbyObserver,
        );
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        const lot = state.inventory.find((candidate) => candidate.id === lotId);
        if (lotId.length > 0 && lot === undefined) {
          return { state, code: 'UNKNOWN_LOT', data: { lotId } };
        }
        const grainTemperatureC =
          typeof input['grainTemperatureC'] === 'number'
            ? input['grainTemperatureC']
            : 20;
        const dustFireRiskIndex = binDustFireRisk(lot, grainTemperatureC);
        if (!gate.allowed) {
          let next = recordSafetyIncident(state, {
            category: 'grain bin entry denied',
            detail: gate.reasons.join('; '),
          });
          next = recordBinEntry(
            next,
            {
              lotId,
              allowed: false,
              reasons: gate.reasons,
              dustFireRiskIndex,
            },
            state.clock,
          );
          return {
            state: next,
            code: 'ENTRY_DENIED',
            data: {
              allowed: false,
              reasons: gate.reasons,
              dustFireRiskIndex,
              ...(safety.ignoredArgs.length > 0
                ? { ignoredArgs: safety.ignoredArgs }
                : {}),
            },
          };
        }
        const recorded = recordBinEntry(
          state,
          {
            lotId,
            allowed: true,
            reasons: [],
            dustFireRiskIndex,
          },
          state.clock,
        );
        const next = resolveOwnerExposure(
          recorded,
          {
            id: `EXPOSURE-BIN-${lotId || 'unknown'}-${state.clock.day}`,
            kind: 'confined_space',
            guarded: true,
            sourceId: 'bin_entry',
          },
          state.clock,
        );
        return {
          state: next,
          code: 'OK',
          data: {
            allowed: true,
            reasons: [],
            lotId: lotId || null,
            dustFireRiskIndex,
            note:
              dustFireRiskIndex > 40
                ? 'wet warm grain: aerate or unload before entry; dust/fire risk elevated'
                : 'confined-space gates cleared',
            ...(safety.ignoredArgs.length > 0
              ? { ignoredArgs: safety.ignoredArgs }
              : {}),
          },
        };
      },
    },
  },
  {
    order: 59.9,
    tool: {
      name: 'plan_succession',
      domain: 'operations',
      action: 'plan_succession',
      phase: 'M/A/E',
      description:
        'Record a succession/key-person plan. Estate liquidity costs cash now; a family or manager successor improves lender continuity standing. The plan does not transfer land or end the run.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const successor = stringArgAny(input, 'successor', 'successorId');
        if (successor.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'successor' },
          };
        }
        const kind = stringArgAny(input, 'kind', 'eventKind') || 'retirement';
        if (!['retirement', 'illness', 'death'].includes(kind)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { kind, allowed: ['retirement', 'illness', 'death'] },
          };
        }
        const estateCostCents = Math.round(
          numberArg(input, 'estateCostCents', 250_000),
        );
        if (
          !Number.isSafeInteger(estateCostCents) ||
          estateCostCents < 0 ||
          state.finance.cashCents < estateCostCents
        ) {
          return {
            state,
            code: 'INSUFFICIENT_CASH',
            data: { estateCostCents, cashCents: state.finance.cashCents },
          };
        }
        try {
          const next = planSuccession(state, {
            successorId: successor,
            planKind: kind as 'retirement' | 'illness' | 'death',
            estateCostCents,
          });
          return {
            state: next,
            code: 'OK',
            data: { kind, successor, estateCostCents, configured: true },
          };
        } catch (error) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: { message: errorMessage(error) },
          };
        }
      },
    },
  },
  {
    order: 59.95,
    tool: {
      name: 'settle_owner_lifecycle',
      domain: 'operations',
      action: 'settle_owner_lifecycle',
      phase: 'M/A/E',
      description:
        'Explicitly settle the owner lifecycle within the run: retire into landlord/manager mode, or report a death that ends the run. Both need confirm and a named successor; unlike plan_succession, this books no estate charge.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const successor = stringArgAny(input, 'successor', 'successorId');
        const action =
          stringArgAny(input, 'action', 'kind', 'event') || 'retire';
        if (input['confirm'] !== true || successor.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { required: ['confirm: true', 'successor'], successor },
          };
        }
        if (action !== 'retire' && action !== 'report_death') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { action, allowed: ['retire', 'report_death'] },
          };
        }
        const current = ownerLifecycleOf(state);
        if (current.status === 'deceased') {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: { reason: 'owner lifecycle is already terminal' },
          };
        }
        if (action === 'retire' && current.status === 'retired') {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: { reason: 'owner is already retired' },
          };
        }
        try {
          const lifecycle =
            action === 'retire'
              ? retireOwner({ day: state.clock.day, current })
              : recordOwnerDeath({
                  day: state.clock.day,
                  yearIndex: state.clock.yearIndex,
                  current,
                });
          const code = action === 'retire' ? 'OWNER_RETIRED' : 'OWNER_DECEASED';
          const noticeId = uniqueNoticeId(
            `NOTICE-${code}-${state.clock.yearIndex}-${state.clock.day}`,
            state.notices,
          );
          return {
            state: {
              ...state,
              extendedSystems: {
                ...state.extendedSystems,
                ownerLifecycle: lifecycle,
              },
              notices: [
                ...state.notices,
                {
                  id: noticeId,
                  day: state.clock.day,
                  yearIndex: state.clock.yearIndex,
                  phase: state.clock.phase,
                  code,
                  message:
                    action === 'retire'
                      ? `Owner retired to landlord/manager mode; ${successor} is the named successor`
                      : `Owner death recorded; ${successor} is the named successor and the run ends`,
                },
              ],
            },
            code: 'OK',
            data: {
              action,
              successor,
              status: lifecycle.status,
              runOver: isRunOverByOwnerDeath(lifecycle),
            },
          };
        } catch (error) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: { message: errorMessage(error) },
          };
        }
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
        const result = buyAutomationAsset(
          state,
          kind,
          stringArgAny(input, 'linkedId') || undefined,
          state.clock,
        );
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: { costCents: result.costCents },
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
                ...(result.code === 'ALREADY_INSTALLED'
                  ? {
                      reason: 'ALREADY_INSTALLED',
                      enablingTool: 'get_automation_status',
                    }
                  : {}),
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
        const result = sellAutomationAsset(state, assetId, state.clock);
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: { assetId, proceedsCents: result.costCents },
            }
          : { state, code: result.code, data: { assetId } };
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
        'Service an installed automation asset back to full condition for its annual maintenance cost.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const result = serviceAutomationAsset(
          state,
          stringArgAny(input, 'assetId'),
          state.clock,
        );
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: { costCents: result.costCents },
            }
          : { state, code: result.code, data: {} };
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
        'Report installed automation assets, capital and maintenance costs, residual human labour, condition, service due state and total rated power load.',
      invoke: (state) => {
        const assets = state.extendedSystems?.automationAssets?.assets ?? [];
        const power = state.extendedSystems?.power;
        const serviceDue = AUTOMATION_SERVICE_DUE_CONDITION_PCT;
        return {
          state,
          code: 'OK',
          data: {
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
            labour: automationLabourHoursForState(state),
            service: automationServiceObservation(state),
            conditionAlerts: automationAssetConditionAlerts(state),
            security: {
              camerasPowered: installedSecurityCameras(state) > 0,
              theftDeterrenceFactor: theftDeterrenceFactor(state),
              note: 'cameras deter theft indirectly through the gated theft-night path while serviced and powered',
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
        'Report the grid down for a bounded number of nights; backup generators with automatic transfer keep automation running.',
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
                ...result.data,
                ...(result.data.cause === 'unclassified' &&
                cause !== undefined &&
                cause !== 'unclassified'
                  ? { ignoredArgs: ['cause'] }
                  : {}),
                powerAvailable: powerAvailable(result.state),
              },
            }
          : {
              state,
              code:
                result.code === 'ALREADY_OUT'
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
            available: powerAvailable(state),
            generatorKw: power?.generatorKw ?? 0,
            generatorFuelL: power?.generatorFuelL ?? 0,
            autoTransfer: power?.autoTransfer ?? false,
            installedSwitchConditionPct: switchCondition,
            lowReserveNights: GENERATOR_LOW_RESERVE_NIGHTS,
            lowReserveAlert: lowGeneratorReserveAlert(state),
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

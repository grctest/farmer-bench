/** Defines agent tools for non-field operations and recurring farm services. */
import { DAYS_PER_CROP_YEAR } from '../../core/calendar.ts';
import {
  AUTOMATION_ASSET_EFFECTS,
  AUTOMATION_ASSET_PROFILES,
  AUTOMATION_EXCHANGE_CAPABILITIES,
  AUTOMATION_SERVICE_DUE_CONDITION_PCT,
  assetForRule,
  automationAssetConditionAlerts,
  automationBackupCoversLoad,
  automationEconomicsForState,
  automationLabourHoursForState,
  automationLoadKw,
  automationLoadWithinBackup,
  automationRuleAssets,
  automationServiceObservation,
  boundAssetIdsForRules,
  buyAutomationAsset,
  firstYearMaintenanceCents,
  hasTrackedPivot,
  installedSecurityCameras,
  isAutomationAssetKind,
  isFarmWideAutomationAsset,
  MAX_AUTOMATION_RULES,
  scaleForAsset,
  sellAutomationAsset,
  serviceAutomationAsset,
} from '../../engine/automation-assets.ts';
import { gateAndPerformBinEntry } from '../../engine/bin-entry.ts';
import { outstandingDisposalDeaths } from '../../engine/care.ts';
import {
  ENERGY_GRID_EXPORT_SHARE,
  ENERGY_SETTLEMENT_DAYS,
} from '../../engine/diversified-enterprises.ts';
import {
  GRID_OUTAGE_ANNUAL_PROBABILITY,
  GRID_OUTAGE_DAYS,
} from '../../engine/events.ts';
import { theftDeterrenceBreakdown } from '../../engine/farm-security.ts';
import { ownerDailyHourCeiling } from '../../engine/labor.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  generatorBurnForNight,
  generatorNightFuelLitres,
  generatorReserveAlertNights,
  generatorReserveCapacityL,
  lowGeneratorReserveAlert,
  MAX_OUTAGE_DAYS,
  MAX_OUTAGE_DAYS_PER_YEAR,
  powerAvailable,
  powerContinuitySummary,
  powerExportQuoteCents,
  powerRecoveryToolForState,
  reportGridOutage,
  standalonePowerSurplusKwh,
} from '../../engine/power-system.ts';
import { autoActivateIrrigationEnabled } from '../../engine/run-config.ts';
import {
  AUTOMATION_RULE_KINDS,
  type AutomationRuleKind,
} from '../../engine/state/advanced-systems-state.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  fundRootStore,
  nextRootStructureId,
  ROOT_STORE_BUILD_OWNER_HOURS,
  rootStoreBuildQuoteCents,
} from '../../engine/storage-logistics.ts';
import {
  YARD_CONTAINMENT_INSTALL_COST_CENTS,
  YARD_DITCH_RANGE_M,
  yardRunoffObservation,
  yardRunoffStateForFarm,
} from '../../engine/tile-drainage.ts';
import {
  chargeWasteDuty,
  collectionMissed,
  deadStockConditionSeverity,
  deadStockDeadlineHours,
  defaultWasteDutyForState,
  hasUnmanagedFlowerCullLot,
  MANURE_STORAGE_DUTY_FILL_PCT,
  nextCollectionDay,
  pollutionRiderFor,
  spillReportStatus,
  WASTE_COLLECTION_INTERVAL_DAYS,
  WASTE_DUTY_KINDS,
  WASTE_INSPECTION_SAMPLE_SIZE,
  type WasteDutyKind,
  wasteCollectionDue,
  wasteDutyCostCents,
  wasteDutyRegulation,
  wasteDutySummary,
  wasteDutyTotalCents,
  wasteInspectionOutcome,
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
        // Read-only inspection preview: the same seeded sample the Night pass
        // will draw, so an agent can see a likely hit before it settles.
        const previewMissed: WasteDutyKind[] = [];
        if (
          (state.extendedSystems?.waste?.spills ?? []).some(
            (spill) => spill.containedAt === undefined,
          )
        ) {
          previewMissed.push('spill_cleanup');
        }
        const previewNowOrdinal = state.clock.yearIndex * 365 + state.clock.day;
        const previewDeadStockOverdue = state.livestock.some((herd) => {
          const remaining = outstandingDisposalDeaths(herd);
          if (remaining.length === 0) return false;
          const oldest = remaining
            .map((death) => death.ordinal)
            .reduce(
              (min, ordinal) => Math.min(min, ordinal),
              previewNowOrdinal,
            );
          const deadlineHours = deadStockDeadlineHours(
            deadStockConditionSeverity({
              healthPct: herd.healthPct,
              diseaseSeverity: herd.disease?.severity,
            }),
          );
          return (previewNowOrdinal - oldest) * 24 > deadlineHours;
        });
        if (previewDeadStockOverdue) previewMissed.push('dead_stock');
        const previewStoragePastFreeboard = (
          state.extendedSystems?.manureStorage?.facilities ?? []
        ).some(
          (facility) =>
            facility.capacityKg > 0 &&
            facility.levelKg / facility.capacityKg >=
              MANURE_STORAGE_DUTY_FILL_PCT,
        );
        if (previewStoragePastFreeboard) previewMissed.push('manure_storage');
        const previewRider = pollutionRiderFor(state);
        const previewOutcome = wasteInspectionOutcome({
          duties: [...WASTE_DUTY_KINDS],
          missed: previewMissed,
          seed: `waste-night:${state.clock.yearIndex}:${state.clock.day}`,
          day: state.clock.day,
          sampleSize: WASTE_INSPECTION_SAMPLE_SIZE,
          spillSize: 0,
          riderActive: previewRider.riderActive,
          riderCapCents: previewRider.remainingCapCents,
        });
        return {
          state,
          code: 'OK',
          data: {
            due,
            day,
            collectionDay,
            inspectionPreview: {
              missedDuties: previewMissed,
              sampled: previewOutcome.sampled,
              missed: previewOutcome.missed,
              missedInSample: previewOutcome.missedInSample,
              standingHit: previewOutcome.standingHit,
              liabilityCents: previewOutcome.liabilityCents,
              regulations: previewOutcome.regulations,
            },
            collectionDaySource:
              explicitCollectionDay !== undefined
                ? 'caller'
                : scheduledByState
                  ? 'state_last_collection'
                  : 'published_interval',
            nextCollectionDay: nextCollectionDay(day, [collectionDay]),
            collectedThisYearAfterScheduledDay,
            lastCollectionDay: waste?.lastCollectionDay ?? null,
            lastCollectionYearIndex: waste?.lastCollectionYearIndex ?? null,
            nightSweep: {
              dueDay: stateCollectionDay,
              dueYearIndex: pickupDueYearIndex ?? null,
              // With no persisted pickup the Night pass schedules the first
              // pick from the published interval, so the sweep matches that
              // same authority instead of reporting not-due forever.
              due: collectionMissed(
                day,
                pickupDueDay ?? WASTE_COLLECTION_INTERVAL_DAYS,
                state.clock.yearIndex,
                pickupDueYearIndex ?? 0,
              ),
              scheduleAuthority: scheduledByState
                ? 'state_last_collection'
                : 'published_interval',
              enablingTool: 'collect_waste',
            },
            flowerCullDuty: {
              due: hasUnmanagedFlowerCullLot(state),
              costCents: wasteDutyCostCents('flower_cull'),
              regulation: wasteDutyRegulation('flower_cull'),
              enablingTool: 'dispose_flower_lot',
            },
            // Publish the duty catalogue and the duty a pickup owes from the
            // persisted state, so the obligation is not a hidden caller choice.
            defaultDuty: defaultWasteDutyForState(state),
            wasteDuty: wasteDutySummary(state),
            dutyCatalogueTotalCents: wasteDutyTotalCents(WASTE_DUTY_KINDS),
            dutyRegulations: WASTE_DUTY_KINDS.map((kind) => ({
              kind,
              costCents: wasteDutyCostCents(kind),
              ...wasteDutyRegulation(kind),
            })),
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
            ? defaultWasteDutyForState(state)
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
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              message: 'unknown field',
              enablingTool: 'get_fields',
              fieldId,
            },
          };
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
    order: 59.6,
    tool: {
      name: 'set_yard_containment',
      domain: 'operations',
      action: 'set_yard_containment',
      phase: '*',
      description:
        'Contain or un-contain the livestock yard beside the ditch, and optionally record its ditch proximity. Installing containment on an uncontained yard posts the published containment cost; the Night runoff route then stops routing to the ditch.',
      inputSchema: schemaWithExtraArgs('set_yard_containment', 'operations', {
        contained: { type: 'boolean' },
        distanceToDitchM: { type: 'number', minimum: 0, maximum: 1000 },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const containedArg =
          input['contained'] === undefined ? undefined : input['contained'];
        if (typeof containedArg !== 'boolean') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'contained' },
          };
        }
        const current = yardRunoffStateForFarm(state);
        const distanceRaw =
          input['distanceToDitchM'] ?? input['distance_to_ditch_m'];
        if (distanceRaw !== undefined) {
          if (
            typeof distanceRaw !== 'number' ||
            !Number.isFinite(distanceRaw) ||
            distanceRaw < 0 ||
            distanceRaw > YARD_DITCH_RANGE_M * 10
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'distanceToDitchM',
                min: 0,
                max: YARD_DITCH_RANGE_M * 10,
              },
            };
          }
        }
        const distanceToDitchM =
          typeof distanceRaw === 'number'
            ? distanceRaw
            : current.distanceToDitchM;
        const installCents =
          containedArg && !current.contained
            ? YARD_CONTAINMENT_INSTALL_COST_CENTS
            : 0;
        let next = {
          ...state,
          yard: {
            ...current,
            contained: containedArg,
            distanceToDitchM,
          },
        };
        if (installCents > 0) {
          const ledger = postLedgerEntry(
            next.ledger,
            state.clock,
            'Yard containment installation',
            [
              {
                accountId: 'utilities',
                direction: 'debit',
                amountCents: installCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: installCents,
              },
            ],
          );
          next = {
            ...next,
            ledger,
            finance: {
              ...next.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          };
        }
        return {
          state: next,
          code: 'OK',
          data: {
            ...yardRunoffObservation(next.yard),
            installCostCents: installCents,
            warning: containedArg
              ? 'yard_runoff:contained_effluent_held_out_of_ditch'
              : 'yard_runoff:uncontained_effluent_routes_to_ditch_on_rain',
          },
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
      description: `Set or cancel a bounded standing Night rule (${AUTOMATION_RULE_KINDS.join(', ')}). Rules are scoped to one field or herd and have a bounded numeric trigger/amount; the Night tick executes only enabled rules. Arguments: ruleType (or rule_type/kind), ruleId (rule_id), fieldId (field_id), herdId (herd_id), assetId, triggerPct, amount, enabled and cancel. Omitting ruleId derives AUTO-<ruleType>; a second different rule of the same kind must pass a distinct ruleId or the call is refused. An enabled irrigation_timer rule proposes an irrigate_run order on its bound field without requiring an irrigation_controller asset; the controller only tunes pivot uniformity, and activating the order needs an owned irrigation_pivot machine plus activate_work_order. The response reports advisoryOnly/prerequisite and the asset profiles (ruleAssets/catalog) so the agent knows before Night whether a rule can execute.`,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          ruleType: {
            type: 'string',
            enum: [...AUTOMATION_RULE_KINDS],
            description: 'Standing rule kind to set or cancel.',
          },
          rule_type: {
            type: 'string',
            enum: [...AUTOMATION_RULE_KINDS],
            description: 'Snake-case alias for ruleType.',
          },
          kind: {
            type: 'string',
            enum: [...AUTOMATION_RULE_KINDS],
            description: 'Alias for ruleType.',
          },
          ruleId: {
            type: 'string',
            description:
              'Explicit rule id; omitted derives AUTO-<ruleType> and collides with a differently scoped rule of the same kind.',
          },
          rule_id: {
            type: 'string',
            description: 'Snake-case alias for ruleId.',
          },
          fieldId: {
            type: 'string',
            description:
              'Field id for field-scoped rules (required for irrigation_timer).',
          },
          field_id: {
            type: 'string',
            description: 'Snake-case alias for fieldId.',
          },
          herdId: {
            type: 'string',
            description:
              'Herd id for herd-scoped rules (required for auto_feeder).',
          },
          herd_id: {
            type: 'string',
            description: 'Snake-case alias for herdId.',
          },
          assetId: {
            type: 'string',
            description:
              'Installed automation asset id bound to this rule; must match the rule kind.',
          },
          asset_id: {
            type: 'string',
            description: 'Snake-case alias for assetId.',
          },
          triggerPct: {
            type: 'number',
            minimum: 0,
            maximum: 100,
            description: 'Moisture trigger percentage for irrigation_timer.',
          },
          amount: {
            type: 'number',
            minimum: 0,
            maximum: 24,
            description: 'Application depth in mm for irrigation_timer.',
          },
          enabled: {
            type: 'boolean',
            description:
              'Set false to cancel the rule (same effect as cancel).',
          },
          cancel: {
            type: 'boolean',
            description: 'Set true to remove the rule by ruleId.',
          },
          dry_run: {
            type: 'boolean',
            description:
              'When true, preview the invocation against isolated state without mutating the farm.',
          },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const kind = stringArgAny(input, 'ruleType', 'rule_type', 'kind');
        const explicitId = stringArgAny(input, 'ruleId', 'rule_id');
        // Cancel is keyed by rule id: a standing rule can be removed without
        // re-stating its kind.
        const id = explicitId || (kind.length > 0 ? `AUTO-${kind}` : '');
        const rules = [...(state.automation?.rules ?? [])];
        const existing = rules.findIndex((candidate) => candidate.id === id);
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
        let fieldId = stringArgAny(input, 'fieldId', 'field_id') || '';
        let herdId = stringArgAny(input, 'herdId', 'herd_id') || '';
        if (fieldId.length > 0 && !state.fields.some((f) => f.id === fieldId)) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              message: 'unknown field',
              enablingTool: 'get_fields',
              fieldId,
            },
          };
        }
        if (
          herdId.length > 0 &&
          !state.livestock.some((h) => h.id === herdId)
        ) {
          return { state, code: 'UNKNOWN_ID', data: { herdId } };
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
          const profile = AUTOMATION_ASSET_PROFILES[asset.kind];
          // An asset that already carries an enterprise binding is the
          // authority when the caller omits the field/herd: adopt it instead
          // of treating the omitted argument as a mismatch. An explicit but
          // different binding is still refused.
          if (asset.linkedId !== undefined) {
            if (profile?.scaleBasis === 'head') {
              if (herdId.length === 0) {
                herdId = asset.linkedId;
              } else if (asset.linkedId !== herdId) {
                return {
                  state,
                  code: 'VALIDATION_ERROR',
                  data: {
                    assetId,
                    herdId,
                    linkedId: asset.linkedId,
                    reason:
                      kind === 'auto_feeder'
                        ? 'feeder bound to another herd'
                        : 'asset bound to another herd',
                    enablingTool: 'set_automation',
                  },
                };
              }
            }
            if (
              profile?.scaleBasis === 'acres' &&
              profile.needsPivot === true
            ) {
              if (fieldId.length === 0) {
                fieldId = asset.linkedId;
              } else if (asset.linkedId !== fieldId) {
                return {
                  state,
                  code: 'VALIDATION_ERROR',
                  data: {
                    assetId,
                    fieldId,
                    linkedId: asset.linkedId,
                    reason: 'irrigation controller bound to another field',
                    enablingTool: 'set_automation',
                  },
                };
              }
            }
          }
          // A binding adopted from the asset must still resolve to a live
          // enterprise before it can be stored on the rule.
          if (
            fieldId.length > 0 &&
            !state.fields.some((f) => f.id === fieldId)
          ) {
            return {
              state,
              code: 'UNKNOWN_FIELD',
              data: {
                message: 'unknown field',
                enablingTool: 'get_fields',
                fieldId,
              },
            };
          }
          if (
            herdId.length > 0 &&
            !state.livestock.some((h) => h.id === herdId)
          ) {
            return { state, code: 'UNKNOWN_ID', data: { herdId } };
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
        if (kind === 'auto_feeder' && herdId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { herdId, reason: 'auto_feeder must bind one herd' },
          };
        }
        if (kind === 'irrigation_timer' && fieldId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              fieldId,
              enablingTool: 'get_fields',
              reason: 'irrigation_timer must bind one field',
            },
          };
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
        if (existing >= 0 && explicitId.length === 0) {
          const previous = rules[existing];
          const sameRule =
            previous !== undefined &&
            previous.kind === rule.kind &&
            (previous.fieldId ?? '') === (rule.fieldId ?? '') &&
            (previous.herdId ?? '') === (rule.herdId ?? '') &&
            (previous.assetId ?? '') === (rule.assetId ?? '') &&
            previous.triggerPct === rule.triggerPct &&
            previous.amount === rule.amount;
          // A default id derived from the rule kind is shared by every asset
          // that enables that kind (e.g. `overnight_work_continuation` serves
          // the scraper, dryer and egg collector). Refuse to silently replace
          // a differently scoped or bound default rule; the caller must name a
          // distinct explicit ruleId instead.
          if (!sameRule) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                ruleId: id,
                conflictingRuleId: previous?.id ?? id,
                existingRule: previous ?? null,
                reason:
                  'default ruleId collides with an existing differently bound rule; pass an explicit distinct ruleId',
                enablingTool: 'set_automation',
              },
            };
          }
        }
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
        const nextState: FarmState = {
          ...state,
          automation: { rules },
        };
        const ruleAssets = automationRuleAssets();
        const ruleAsset = ruleAssets.find((item) => item.ruleKind === kind);
        const boundAsset = assetForRule(
          nextState,
          rule.kind,
          rule.herdId ?? rule.fieldId,
          rule.assetId,
        );
        const advisoryOnly =
          rule.enabled &&
          kind !== 'irrigation_timer' &&
          boundAsset === undefined;
        const prerequisite = advisoryOnly
          ? `No serviced '${kind}' asset is bound; the Night rule records no_execution_seam until one is installed. Buy one with buy_automation assetKind=${
              ruleAsset?.assetKinds[0] ?? kind
            } then call set_automation with its assetId.`
          : kind === 'irrigation_timer' && rule.enabled
            ? 'At Night this rule proposes an irrigate_run order; activating it needs an owned irrigation_pivot machine and activate_work_order.'
            : undefined;
        return {
          state: nextState,
          code: 'OK',
          data: {
            ...rule,
            advisoryOnly,
            ...(prerequisite === undefined ? {} : { prerequisite }),
            boundAssetId: boundAsset?.id ?? null,
            ruleAssets,
            catalog: AUTOMATION_ASSET_PROFILES,
          },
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
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          capacity: { type: 'number' },
          capacityUnit: { type: 'string' },
          unit: { type: 'string' },
          structureId: { type: 'string' },
          structure_id: { type: 'string' },
          name: { type: 'string' },
          costCents: { type: 'number', readOnly: true },
        },
      },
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
        const ownerHourCeiling = ownerDailyHourCeiling();
        if (
          wellbeing !== undefined &&
          workedHoursToday + ROOT_STORE_BUILD_OWNER_HOURS > ownerHourCeiling
        ) {
          return {
            state,
            code: 'OWNER_HOURS_EXCEEDED',
            data: {
              workedHoursToday,
              requestedHours: ROOT_STORE_BUILD_OWNER_HOURS,
              limitHours: ownerHourCeiling,
              maxHoursPerDay: ownerHourCeiling,
              enablingTool: 'advance_one_day',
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
          costBasisCents: costCents,
          fullResaleValueCents: costCents,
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
        'Request confined-space entry into a grain bin. Oxygen, crusting, harness and standby-observer gates are enforced; a denied entry records a BIN_ENTRY_DENIED notice without an incident charge. Also reports dust/fire risk for the selected lot from moisture, temperature and wet-holding hours.',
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
        'Purchase and install a capital automation asset after a scale gate. Automation is a late-stage upgrade: small farms are refused. assetKind selects the asset; auto_feeder requires linkedId (one herd), and irrigation_controller needs a tracked pivot (needsPivot), so pass the herd/field or inspect_pivot before buying.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          assetKind: {
            type: 'string',
            description: 'Automation asset kind to purchase.',
          },
          linkedId: {
            type: 'string',
            description:
              'Herd id for auto_feeder (required); ignored for farm-wide assets.',
          },
          dry_run: {
            type: 'boolean',
            description:
              'When true, preview the invocation against isolated state without mutating the farm.',
          },
        },
      },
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
                ...(result.assetId === undefined
                  ? {}
                  : { assetId: result.assetId }),
                costCents: result.costCents,
                assetKind: kind,
                capitalCents: profile.capitalCents,
                annualMaintenanceCents: profile.annualMaintenanceCents,
                firstYearMaintenanceCents: firstYearMaintenanceCents(
                  kind,
                  state.clock.day,
                ),
                powerKw: profile.powerKw,
                hoursSavedPerDay: profile.hoursSavedPerDay,
                hoursStillRequiredPerDay:
                  profile.labourHoursStillRequiredPerDay,
                ...(linkedId !== undefined && isFarmWideAutomationAsset(kind)
                  ? { ignoredArgs: ['linkedId'] }
                  : {}),
                ...(profile.needsPivot === true ? { needsPivot: true } : {}),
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
                reason:
                  result.code === 'VALIDATION_ERROR' && kind === 'auto_feeder'
                    ? 'HERD_REQUIRED'
                    : result.code,
                ...(result.code === 'VALIDATION_ERROR' && kind === 'auto_feeder'
                  ? {
                      requiredArg: 'linkedId',
                      message:
                        'auto_feeder serves one herd: pass linkedId with a herd id from get_herd_status',
                    }
                  : {}),
                capitalCents: profile.capitalCents,
                annualMaintenanceCents: profile.annualMaintenanceCents,
                powerKw: profile.powerKw,
                minScale: profile.minScale,
                scaleBasis: profile.scaleBasis,
                currentScale: scaleForAsset(state, kind, linkedId),
                ...(profile.needsPivot === true
                  ? {
                      needsPivot: true,
                      ...(result.code === 'SCALE_NOT_MET'
                        ? {
                            message:
                              'irrigation_controller needs at least 40 acres carrying a tracked pivot: a parcel with the irrigation_pivot feature, an owned irrigation_pivot machine installed on a field, or a recorded uniformity reading via inspect_pivot',
                          }
                        : {}),
                    }
                  : result.code === 'SCALE_NOT_MET' &&
                      profile.scaleBasis === 'head'
                    ? {
                        message: `${kind} needs at least ${profile.minScale} head${
                          profile.targetSpeciesIds === undefined
                            ? ''
                            : ` of ${profile.targetSpeciesIds.join('/')}`
                        } (current ${scaleForAsset(state, kind, linkedId)}); add eligible livestock with buy_livestock`,
                      }
                    : {}),
                // Every refusal names its recovery: a scale gap needs more
                // acreage, cash needs the operating line, and a full asset
                // list is freed by selling one.
                enablingTool:
                  result.code === 'INSUFFICIENT_FUNDS'
                    ? 'borrow_operating_line'
                    : result.code === 'RECORD_CAP_EXCEEDED'
                      ? 'sell_automation'
                      : result.code === 'SCALE_NOT_MET'
                        ? profile.needsPivot === true
                          ? 'inspect_pivot'
                          : profile.scaleBasis === 'head'
                            ? 'buy_livestock'
                            : 'create_lease'
                        : result.code === 'VALIDATION_ERROR' &&
                            kind === 'auto_feeder'
                          ? 'get_herd_status'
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
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          assetId: {
            type: 'string',
            description: 'Installed automation asset id to service.',
          },
          asset_id: {
            type: 'string',
            description: 'Snake-case alias for assetId.',
          },
          dry_run: {
            type: 'boolean',
            description:
              'When true, preview the invocation against isolated state without mutating the farm.',
          },
        },
      },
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
        'Report installed automation assets, standing Night rules, capital and maintenance costs, residual human labour, condition, service due state, last Night execution, rated power load, cash economics and the pivot water-delivery path. An enabled irrigation_timer rule proposes an irrigate_run work order without requiring an irrigation_controller; the controller only tunes pivot uniformity. Activating the water order needs an owned irrigation_pivot machine and a qualified operator (activate_work_order).',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          dry_run: {
            type: 'boolean',
            description:
              'When true, preview the invocation against isolated state without mutating the farm.',
          },
        },
      },
      invoke: (state) => {
        const assets = state.extendedSystems?.automationAssets?.assets ?? [];
        const power = state.extendedSystems?.power;
        const cameraAssets = assets.filter(
          (asset) => asset.kind === 'security_camera',
        );
        const securityBreakdown = theftDeterrenceBreakdown(state);
        const serviceDue = AUTOMATION_SERVICE_DUE_CONDITION_PCT;
        const rawRules = state.automation?.rules ?? [];
        const boundAssetIds = boundAssetIdsForRules(state);
        const rules = rawRules.map((rule) => {
          const boundAsset = assetForRule(
            state,
            rule.kind,
            rule.herdId ?? rule.fieldId,
            rule.assetId,
          );
          return {
            ...rule,
            boundAssetId: boundAsset?.id ?? null,
            advisory: rule.enabled && boundAsset === undefined,
          };
        });
        const pivotMachines = (state.machinery?.machines ?? []).filter(
          (machine) =>
            machine.equipmentId === 'irrigation_pivot' &&
            machine.outOfService !== true &&
            machine.condition > 0,
        );
        const pivots = state.fields
          .filter((field) => hasTrackedPivot(state, field))
          .map((field) => {
            const pivot = pivotMachines.find(
              (machine) =>
                machine.installedFieldId === undefined ||
                machine.installedFieldId === field.id,
            );
            return {
              fieldId: field.id,
              acres: field.acres,
              pivotUniformityPct: field.pivotUniformityPct ?? null,
              pivotMachineId: pivot?.machineId ?? null,
              pivotReady: pivot !== undefined,
            };
          });
        const nightWears =
          state.extendedSystems?.lastAutomationNight?.wears ?? [];
        return {
          state,
          code: 'OK',
          data: {
            rules,
            advisoryRuleIds: rules
              .filter((rule) => rule.advisory)
              .map((rule) => rule.id),
            boundAssetIds: [...boundAssetIds],
            lastNight: state.extendedSystems?.lastAutomationNight ?? null,
            nightWears,
            // Engine asset rules only: the rule kinds and the asset kinds
            // that execute them come from automation-assets, so the UI can
            // never show a rule the engine cannot run.
            ruleAssets: automationRuleAssets(),
            assetEffects: AUTOMATION_ASSET_EFFECTS,
            exchange: AUTOMATION_EXCHANGE_CAPABILITIES,
            assets: assets.map((asset) => {
              const lastNight =
                state.extendedSystems?.lastAutomationNight ?? null;
              const boundRuleIds = new Set(
                rules
                  .filter(
                    (rule) =>
                      rule.boundAssetId === asset.id ||
                      rule.assetId === asset.id,
                  )
                  .map((rule) => rule.id),
              );
              const execution = (lastNight?.executions ?? []).find(
                (item) =>
                  item.ruleId === `asset:${asset.id}` ||
                  boundRuleIds.has(item.ruleId),
              );
              const wear = nightWears.find((item) => item.assetId === asset.id);
              return {
                ...asset,
                wornOut: asset.conditionPct <= 0,
                serviceDue: asset.conditionPct <= serviceDue,
                enablingTool:
                  asset.conditionPct <= serviceDue
                    ? 'service_automation'
                    : null,
                lastRun:
                  execution === undefined
                    ? null
                    : {
                        applied: execution.applied,
                        ...(execution.monitored === true
                          ? { monitored: true }
                          : {}),
                        reason: execution.reason,
                      },
                woreThisNight: wear !== undefined,
                ...(wear === undefined
                  ? {}
                  : {
                      conditionWearThisNightPct: wear.wearPct,
                      conditionBeforePct: wear.conditionBeforePct,
                    }),
                ...(asset.kind === 'robotic_milker'
                  ? {
                      milkingEffect:
                        'stamp-only: missedMilkings/lastMilkDay; call collect for a graded milk lot with withdrawal, SCC and tank gates',
                    }
                  : {}),
              };
            }),
            profiles: Object.fromEntries(
              (
                Object.keys(AUTOMATION_ASSET_PROFILES) as Array<
                  keyof typeof AUTOMATION_ASSET_PROFILES
                >
              ).map((kind) => {
                const profile = AUTOMATION_ASSET_PROFILES[kind];
                const currentScale = scaleForAsset(state, kind);
                return [
                  kind,
                  {
                    ...profile,
                    currentScale,
                    purchasableNow: currentScale >= profile.minScale,
                  },
                ];
              }),
            ),
            totalLoadKw: automationLoadKw(state),
            backupCapacityKw: power?.generatorKw ?? 0,
            loadWithinBackup: automationLoadWithinBackup(state),
            ...(automationLoadWithinBackup(state)
              ? {}
              : {
                  powerEnablingTool: powerRecoveryToolForState(state),
                  powerHint:
                    'Automation load exceeds current backup power; call report_grid_outage to inspect the outage, then refuel_generator or buy_automation a sufficient generator (or service_automation the transfer switch).',
                }),
            backupCoversLoad: automationBackupCoversLoad(state),
            powerBilling: {
              ratedLoadKw: automationLoadKw(state),
              billedOnGrid: false,
              note: 'Rated automation load sizes backup generation and gates outages; grid electricity for automation is not separately metered, and only a carried outage night bills generator fuel.',
            },
            labour: automationLabourHoursForState(state),
            maintenance: {
              basis: 'installed_asset_annual',
              installedAssetCount: assets.length,
              annualMaintenanceCents: assets.reduce(
                (total, asset) =>
                  total +
                  (AUTOMATION_ASSET_PROFILES[asset.kind]
                    ?.annualMaintenanceCents ?? 0),
                0,
              ),
              note: 'Annual maintenance is billed once per crop year for every installed asset, even when no enabled rule binds it; the Night labour saving and still-required labour charge apply only to serviced, rule-bound assets.',
            },
            service: automationServiceObservation(state),
            conditionAlerts: automationAssetConditionAlerts(state),
            economics: automationEconomicsForState(state),
            waterDelivery: {
              ruleKind: 'irrigation_timer',
              controllerRequiredForWaterOrder: false,
              pivotMachineRequiredForActivation: true,
              autoActivateIrrigationEnabled: autoActivateIrrigationEnabled(
                state.runConfig,
              ),
              pivots,
              missingPivotFields: pivots
                .filter((pivot) => !pivot.pivotReady)
                .map((pivot) => pivot.fieldId),
              enablingTool: pivots.some((pivot) => !pivot.pivotReady)
                ? 'buy_machine'
                : 'activate_work_order',
              note: 'An irrigation_timer rule proposes an irrigate_run order at Night with or without an irrigation_controller; activating it needs an owned irrigation_pivot machine on the field (buy_machine, optionally financed or leased) and a qualified operator via activate_work_order. The controller only tunes pivot uniformity.',
            },
            security: {
              camerasPowered: cameraAssets.length > 0 && powerAvailable(state),
              cameraCount: cameraAssets.length,
              servicedPoweredCameraCount: installedSecurityCameras(state),
              cameraShare: securityBreakdown.cameraShare,
              theftDeterrenceFactor: securityBreakdown.factor,
              theftDeterrenceBreakdown: securityBreakdown,
              cameraEffect: AUTOMATION_ASSET_EFFECTS.security_camera,
              note: 'the camera Night effect is notice-only and changes no state; it does not directly reduce theft. Theft deterrence is applied separately by the gated theft-night path from a serviced, powered camera bound to an enabled security rule',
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
        const available = powerAvailable(state);
        const recoveryTool = available
          ? null
          : powerRecoveryToolForState(state);
        // A generator installed without a transfer switch cannot carry an
        // outage; name the tool that installs the switch before an outage.
        const generatorNeedsTransfer =
          power !== undefined && power.generatorKw > 0 && !power.autoTransfer;
        const switchCondition = (
          state.extendedSystems?.automationAssets?.assets ?? []
        )
          .filter((asset) => asset.kind === 'generator_auto_transfer')
          .map((asset) => asset.conditionPct);
        const lowReserveNights = generatorReserveAlertNights(state);
        const lowReserveThresholdL =
          lowReserveNights * generatorBurnForNight(power?.generatorKw ?? 0);
        return {
          state,
          code: 'OK',
          data: {
            power: power ?? null,
            seamPresent: power !== undefined,
            assumedUp: power === undefined,
            available,
            generatorKw: power?.generatorKw ?? 0,
            generatorFuelL: power?.generatorFuelL ?? 0,
            reserveCapacityL: generatorReserveCapacityL(state),
            autoTransfer: power?.autoTransfer ?? false,
            installedSwitchConditionPct: switchCondition,
            lowReserveNights,
            lowReserveThresholdL,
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
            recoveryTool,
            enablingTool:
              recoveryTool ??
              (generatorNeedsTransfer
                ? 'buy_automation'
                : 'settle_power_export'),
            ...(generatorNeedsTransfer
              ? { generatorTransferEnablingTool: 'buy_automation' }
              : {}),
            standaloneSurplus:
              typeof generatedKwh === 'number'
                ? {
                    generatedKwh,
                    meteredKwh: standalonePowerSurplusKwh(state, generatedKwh),
                    enablingTool: 'meter_standalone_generation',
                    creditTool: 'sell_power_export',
                  }
                : null,
            note: 'the transfer switch is installed at purchase; the Night effect only reports standby, and fuel burns on a carried outage night',
          },
        };
      },
    },
  },
];

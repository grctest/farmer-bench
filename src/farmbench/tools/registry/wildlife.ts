/** Agent tools for vertebrate crop protection: scouting, controls and status. */
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { pestCropValueCentsPerAcre } from '../../engine/pests.ts';
import {
  scoutingCostCents,
  scoutingOwnerHours,
} from '../../engine/scouting.ts';
import {
  controlEfficacy,
  freshWildlifeObservation,
  installWildlifeControl,
  isWildlifeControlId,
  observedWildlifePressureStatus,
  recordWildlifeObservation,
  targetObservedPressure,
  WILDLIFE_CONTROLS,
  WILDLIFE_CROP_VALUE_CENTS_PER_ACRE,
  WILDLIFE_IDS,
  WILDLIFE_PROFILES,
  wildlifeControlStatus,
  wildlifeInSeasonOnDay,
  wildlifeObservation,
  wildlifeObservedDamageBreakdown,
  wildlifeTreatmentDecision,
} from '../../engine/wildlife.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
} from '../registry-types.ts';
import {
  addOwnerHours,
  MAX_OWNER_WORK_HOURS_PER_DAY,
  ownerHoursToday,
} from './info-common.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

/** Resolves the field's planted-crop value for wildlife payback pricing.
 * Purpose: the gate prices the crop the field actually grows, falling back to
 * the disclosed provisional constant only when the catalog has no value.
 * Owner: this module; Sync: `pestCropValueCentsPerAcre`. */
function resolveWildlifeCropValue(
  field: { readonly cropStand?: { readonly cropId: string } },
  catalog: ToolInvocationContext['catalog'],
): {
  readonly value: number;
  readonly basis: 'catalog' | 'provisional_flat_proxy';
} {
  const cropId = field.cropStand?.cropId;
  const crop =
    cropId === undefined
      ? undefined
      : catalog?.crops.crops.find((candidate) => candidate.id === cropId);
  const catalogValue = pestCropValueCentsPerAcre(crop);
  return catalogValue === undefined
    ? {
        value: WILDLIFE_CROP_VALUE_CENTS_PER_ACRE,
        basis: 'provisional_flat_proxy',
      }
    : { value: catalogValue, basis: 'catalog' };
}

/** Reads a boolean argument from its camelCase or snake_case spelling. */
function booleanArgAny(
  args: Record<string, unknown>,
  ...keys: string[]
): boolean | undefined {
  for (const key of keys) {
    const value = args[key];
    if (typeof value === 'boolean') return value;
  }
  return undefined;
}

// @lat: [[precision-agronomy#Precision agronomy#Vertebrate pests]]
/** Tool entries for the opt-in vertebrate pest domain. */
export const wildlifeToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 91.1,
    tool: {
      name: 'scout_wildlife',
      domain: 'field_work',
      action: 'scout_wildlife',
      phase: 'M/A/E',
      description:
        'Buy a vertebrate-pest scouting visit for one field. On crop fields configure_machine and plant_field first; scouting is available in M/A/E phases, not in reflection. Charges the standard scouting fee and owner hours, returns a seeded noisy per-species pressure estimate, and appends a bounded wildlife observation. Noise is engine-controlled; noiseMultiplier/noise_multiplier is honoured within the published 0.5-2 range and echoed beside the observation. Scouting activates the wildlife damage model for this field on any in-season host crop even when the noisy reading rounds to zero (belowDetection: true); get_wildlife_status reports the sighting-derived damage factor and the per-species damage share so the loss is attributable.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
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
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const noiseRaw = input['noiseMultiplier'] ?? input['noise_multiplier'];
        const noiseMultiplier =
          typeof noiseRaw === 'number' && Number.isFinite(noiseRaw)
            ? Math.min(2, Math.max(0.5, noiseRaw))
            : 1;
        const cropId = field.cropStand?.cropId;
        const inSeasonHost =
          cropId !== undefined &&
          WILDLIFE_IDS.some(
            (speciesId) =>
              (
                WILDLIFE_PROFILES[speciesId].crops as readonly string[]
              ).includes(cropId) &&
              wildlifeInSeasonOnDay(speciesId, state.clock.day),
          );
        const seamWasActive = field.wildlife !== undefined;
        const costCents = scoutingCostCents(field.acres);
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: costCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ownerHours = scoutingOwnerHours(field.acres);
        const hoursWorked = ownerHoursToday(state) + ownerHours;
        if (hoursWorked > MAX_OWNER_WORK_HOURS_PER_DAY) {
          return {
            state,
            code: 'NO_OPERATOR',
            data: {
              ownerHoursToday: ownerHoursToday(state),
              requestedHours: ownerHours,
              limitHours: MAX_OWNER_WORK_HOURS_PER_DAY,
            },
          };
        }
        const values = wildlifeObservation(
          field,
          state.clock,
          seed,
          noiseMultiplier,
        );
        const recorded = recordWildlifeObservation(
          state,
          fieldId,
          values,
          state.clock,
          undefined,
          { allowZero: inSeasonHost },
        );
        if (!recorded.ok) {
          return { state, code: recorded.code, data: { fieldId } };
        }
        const seamActive =
          recorded.state.fields.find((item) => item.id === fieldId)
            ?.wildlife !== undefined;
        if (!recorded.recorded) {
          // A zero draw outside an in-season host window is a no-op on any
          // field; never charge the scouting fee or claim activation for it.
          return {
            state: recorded.state,
            code: 'NO_WILDLIFE_OBSERVATION',
            data: {
              fieldId,
              costCents: 0,
              values,
              seamActive,
              damageModelActivated: false,
              reason:
                field.cropStand === undefined
                  ? 'no-planted-stand'
                  : 'out-of-season-or-non-host',
              message:
                field.cropStand === undefined
                  ? 'field has no planted stand to scout'
                  : 'no host vertebrate species is in its seasonal window for this crop',
              // A fallow field has nothing to scout; a planted field outside
              // the species window is retried with another scout visit.
              enablingTool:
                field.cropStand === undefined
                  ? 'plant_field'
                  : 'scout_wildlife',
            },
          };
        }
        const withHours = addOwnerHours(recorded.state, ownerHours);
        const ledger = postLedgerEntry(
          withHours.ledger,
          state.clock,
          `Wildlife scouting: ${fieldId}`,
          [
            {
              accountId: 'crop_protection',
              direction: 'debit',
              amountCents: costCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: costCents },
          ],
        );
        return {
          state: {
            ...withHours,
            ledger,
            finance: {
              ...withHours.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          },
          code: 'OK',
          data: {
            fieldId,
            costCents,
            ownerHours,
            values,
            noiseMultiplier,
            seamActive,
            damageModelActivated: !seamWasActive && seamActive,
            ...(Object.values(values).every((value) => value === 0)
              ? { belowDetection: true }
              : {}),
          },
        };
      },
    },
  },
  {
    order: 91.2,
    tool: {
      name: 'install_wildlife_control',
      domain: 'field_work',
      action: 'install_wildlife_control',
      phase: 'M/A/E',
      description:
        'Buy and install one physical or deterrent wildlife control on a field. Installing alone never activates vertebrate damage on an unscouted field; scout_wildlife is the opt-in that records a sighting and activates the damage model. The economic payback threshold is enforced by default against a fresh scout_wildlife sighting priced at the field crop catalog value (cropValueCentsPerAcre; cropValueBasis=provisional_flat_proxy falls back to 100000): with no fresh sighting the install is refused as SCOUT_REQUIRED, and a below-threshold purchase is refused before cash moves. Pass advisoryOnly=true (or advisory_only) for research to record the control without enforcement, or enforcePayback=false (or enforce_payback); the effective flag is echoed back. Returns cost, the requested controlId, the recordId and the crop value basis; efficacy decays and controls expire.',
      inputSchema: schemaWithExtraArgs(
        'install_wildlife_control',
        'field_work',
        {
          advisoryOnly: { type: 'boolean' },
          advisory_only: { type: 'boolean' },
          enforcePayback: { type: 'boolean' },
          enforce_payback: { type: 'boolean' },
        },
      ),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const controlId = stringArgAny(input, 'controlId', 'control_id');
        if (!isWildlifeControlId(controlId)) {
          return {
            state,
            code: 'UNKNOWN_PRODUCT',
            data: {
              controlId,
              allowedControlIds: Object.keys(WILDLIFE_CONTROLS),
            },
          };
        }
        const advisoryOnly =
          booleanArgAny(input, 'advisoryOnly', 'advisory_only') === true;
        const enforcePaybackInput = booleanArgAny(
          input,
          'enforcePayback',
          'enforce_payback',
        );
        const requireEconomicPayback =
          !advisoryOnly && enforcePaybackInput !== false;
        const field = state.fields.find((item) => item.id === fieldId);
        const cropValue = resolveWildlifeCropValue(
          field ?? {},
          context?.catalog,
        );
        const result = installWildlifeControl(
          state,
          fieldId,
          controlId,
          state.clock,
          {
            requireEconomicPayback,
            cropValueCentsPerAcre: cropValue.value,
            cropValueBasis: cropValue.basis,
          },
        );
        const pricing = {
          cropValueCentsPerAcre: cropValue.value,
          cropValueBasis: cropValue.basis,
          enforcePayback: requireEconomicPayback,
          advisoryOnly,
        };
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                fieldId,
                controlId,
                costCents: result.costCents,
                targets: WILDLIFE_CONTROLS[controlId].targetIds,
                ...pricing,
                ...(result.data ?? {}),
              },
            }
          : {
              state,
              code: result.code,
              data: {
                fieldId,
                controlId,
                ...pricing,
                ...(result.code === 'SCOUT_REQUIRED' ||
                result.code === 'BELOW_ECONOMIC_THRESHOLD'
                  ? { enablingTool: 'scout_wildlife' }
                  : {}),
                ...(result.data ?? {}),
              },
            };
      },
    },
  },
  {
    order: 91.3,
    tool: {
      name: 'get_wildlife_status',
      domain: 'field_work',
      action: 'get_wildlife_status',
      phase: '*',
      readOnly: true,
      description:
        'Report the latest noisy wildlife pressure readings, installed controls and remaining efficacy for a field, plus the sighting-derived damage factor and per-species damage share (the share names which species drives the loss; expired controls stay readable with expired: true). With a fresh sighting and no installed controls, also returns economic recommendations for each candidate control priced at the field crop catalog value (cropValueCentsPerAcre); a stale or missing sighting omits recommendations and names scout_wildlife. Read-only; returns nulls when the field has never been scouted or protected.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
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
        const installed = field.wildlife?.controls ?? [];
        const controlHistory = field.wildlife?.controlHistory ?? [];
        const pressureStatus = observedWildlifePressureStatus(
          field,
          state.clock,
        );
        const observation = freshWildlifeObservation(field, state.clock);
        const decisionValues = observation?.values;
        const cropValue = resolveWildlifeCropValue(field, context?.catalog);
        // Advisory only: derived from the fresh noisy sighting, never from the
        // hidden seeded draw, so a status read cannot reverse the pressure.
        const damage = wildlifeObservedDamageBreakdown(field, state.clock);
        const damageModelActive =
          (field.wildlife?.observations.length ?? 0) > 0;
        const hasActiveControl = installed.some(
          (control) => controlEfficacy(control, state.clock) > 0,
        );
        const recommendations =
          decisionValues !== undefined && !hasActiveControl
            ? Object.entries(WILDLIFE_CONTROLS).map(([controlId, control]) => {
                const decision = wildlifeTreatmentDecision(
                  control,
                  targetObservedPressure(control, decisionValues),
                  cropValue.value,
                  decisionValues,
                  field.acres,
                  field.cropStand?.cropId,
                );
                return {
                  controlId,
                  treat: decision.treat,
                  economicThreshold: decision.economicThreshold,
                  netBenefitCentsPerAcre: decision.netBenefitCentsPerAcre,
                  preventableLossCents: decision.preventableLossCents,
                  netBenefitCents: decision.netBenefitCents,
                };
              })
            : undefined;
        return {
          state,
          code: 'OK',
          data: {
            fieldId,
            observedPressure: pressureStatus.pressure,
            observationAgeDays: pressureStatus.observationAgeDays,
            staleObservation: pressureStatus.stale,
            lastObservation: observation?.values ?? null,
            seamActive: field.wildlife !== undefined,
            damageModelActive,
            cropValueCentsPerAcre: cropValue.value,
            cropValueBasis: cropValue.basis,
            fieldDamageFactor:
              field.wildlife === undefined || observation === undefined
                ? null
                : damage.factor,
            damageShare:
              field.wildlife === undefined || observation === undefined
                ? 0
                : damage.totalDamageShare,
            damageBreakdown:
              field.wildlife === undefined || observation === undefined
                ? []
                : damage.species,
            ...(damageModelActive
              ? {}
              : {
                  activationNotice:
                    'Scouting activates wildlife damage on this field; use controls to reduce the damage factor.',
                }),
            ...(decisionValues === undefined
              ? {
                  enablingTool: 'scout_wildlife',
                  staleRecommendations: {
                    reason: damageModelActive
                      ? 'stale-sighting'
                      : 'no-sighting',
                    enablingTool: 'scout_wildlife',
                  },
                }
              : {
                  // Fresh sighting: name the next action the readout enables.
                  enablingTool: hasActiveControl
                    ? 'scout_wildlife'
                    : 'install_wildlife_control',
                }),
            ...(recommendations === undefined ? {} : { recommendations }),
            controls: [...installed, ...controlHistory].map((control) => {
              const profile = isWildlifeControlId(control.controlId)
                ? WILDLIFE_CONTROLS[control.controlId]
                : undefined;
              const decision =
                profile === undefined || decisionValues === undefined
                  ? null
                  : wildlifeTreatmentDecision(
                      profile,
                      targetObservedPressure(profile, decisionValues),
                      cropValue.value,
                      decisionValues,
                      field.acres,
                      field.cropStand?.cropId,
                    );
              const status = wildlifeControlStatus(control, state.clock);
              return {
                id: control.id,
                controlId: control.controlId,
                efficacy: controlEfficacy(control, state.clock),
                expired: status.expired,
                ...(decision === null
                  ? {}
                  : {
                      economicThreshold: decision.economicThreshold,
                      economicPayback: decision.treat,
                      netBenefitCentsPerAcre: decision.netBenefitCentsPerAcre,
                      preventableLossCents: decision.preventableLossCents,
                      netBenefitCents: decision.netBenefitCents,
                    }),
              };
            }),
          },
        };
      },
    },
  },
];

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
  wildlifeDamageBreakdown,
  wildlifeObservation,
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
        'Buy a vertebrate-pest scouting visit for one field. On crop fields configure_machine and plant_field first; scouting is available in M/A/E phases, not in reflection. Charges the standard scouting fee and owner hours, returns a seeded noisy per-species pressure estimate, and appends a bounded wildlife observation. Noise is engine-controlled (a caller-supplied noiseMultiplier is ignored and echoed in ignoredArgs). Scouting activates the wildlife damage model for this field; get_wildlife_status reports the resulting damage factor and the per-species damage share so the loss is attributable.',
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
        const noiseMultiplier = 1;
        const noiseArgSupplied =
          input['noiseMultiplier'] !== undefined ||
          input['noise_multiplier'] !== undefined;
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
        );
        if (!recorded.ok) {
          return { state, code: recorded.code, data: { fieldId } };
        }
        const seamActive =
          recorded.state.fields.find((item) => item.id === fieldId)
            ?.wildlife !== undefined;
        if (!recorded.recorded) {
          // A zero draw on an unseamed field changes nothing; never charge the
          // scouting fee or claim activation for it.
          return {
            state: recorded.state,
            code: 'NO_WILDLIFE_OBSERVATION',
            data: {
              fieldId,
              costCents: 0,
              values,
              seamActive,
              damageModelActivated: false,
              enablingTool: 'plant_field',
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
            seamActive,
            damageModelActivated: !seamWasActive && seamActive,
            ...(noiseArgSupplied ? { ignoredArgs: ['noiseMultiplier'] } : {}),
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
        'Buy and install one physical or deterrent wildlife control on a field. The economic payback threshold is enforced by default against a fresh scout_wildlife sighting priced at the field crop catalog value (cropValueCentsPerAcre; cropValueBasis=provisional_flat_proxy falls back to 100000): with no fresh sighting the install is refused as SCOUT_REQUIRED, and a below-threshold purchase is refused before cash moves. Pass advisoryOnly=true (or advisory_only) for research to record the control without enforcement, or enforcePayback=false (or enforce_payback); the effective flag is echoed back. Returns cost, the requested controlId, the recordId and the crop value basis; efficacy decays and controls expire.',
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
          return { state, code: 'UNKNOWN_PRODUCT', data: { controlId } };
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
        'Report the latest noisy wildlife pressure readings, installed controls and remaining efficacy for a field, plus the field damage factor and per-species damage share derived from the seeded model (the share names which species drives the loss). With a fresh sighting and no installed controls, also returns economic recommendations for each candidate control priced at the field crop catalog value (cropValueCentsPerAcre); a stale or missing sighting omits recommendations and names scout_wildlife. Read-only; returns nulls when the field has never been scouted or protected.',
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
        const seed = context?.seed ?? 'farmbench';
        const pressureStatus = observedWildlifePressureStatus(
          field,
          state.clock,
        );
        const observation = freshWildlifeObservation(field, state.clock);
        const decisionValues = observation?.values;
        const cropValue = resolveWildlifeCropValue(field, context?.catalog);
        const damage = wildlifeDamageBreakdown(field, state.clock, seed);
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
              field.wildlife === undefined ? null : damage.factor,
            damageShare: damage.totalDamageShare,
            damageBreakdown: damage.species,
            ...(damageModelActive
              ? {}
              : {
                  activationNotice:
                    'Scouting activates wildlife damage on this field; use controls to reduce the damage factor.',
                }),
            ...(decisionValues === undefined
              ? {
                  staleRecommendations: {
                    reason: damageModelActive
                      ? 'stale-sighting'
                      : 'no-sighting',
                    enablingTool: 'scout_wildlife',
                  },
                }
              : {}),
            ...(recommendations === undefined ? {} : { recommendations }),
            controls: installed.map((control) => {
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
                    );
              return {
                id: control.id,
                controlId: control.controlId,
                efficacy: controlEfficacy(control, state.clock),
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

/** Agent tools for vertebrate crop protection: scouting, controls and status. */
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { scoutingCostCents } from '../../engine/scouting.ts';
import {
  controlEfficacy,
  freshWildlifeObservation,
  installWildlifeControl,
  isWildlifeControlId,
  observedWildlifePressureStatus,
  recordWildlifeObservation,
  targetObservedPressure,
  WILDLIFE_CONTROLS,
  wildlifeFieldFactor,
  wildlifeObservation,
  wildlifePressure,
  wildlifeTreatmentDecision,
} from '../../engine/wildlife.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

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
        'Buy a vertebrate-pest scouting visit for one field. On crop fields configure_machine and plant_field first; scouting is available in M/A/E phases, not in reflection. Charges the standard scouting fee, returns a seeded noisy per-species pressure estimate, and appends a bounded wildlife observation. Scouting activates the wildlife damage model for this field; get_wildlife_status reports the resulting damage factor.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const noiseMultiplier = 1;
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
        const ledger = postLedgerEntry(
          recorded.state.ledger,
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
            ...recorded.state,
            ledger,
            finance: {
              ...recorded.state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          },
          code: 'OK',
          data: {
            fieldId,
            costCents,
            values,
            seamActive,
            damageModelActivated: !seamWasActive && seamActive,
            ...(input['noiseMultiplier'] === undefined
              ? {}
              : { ignoredArgs: ['noiseMultiplier'] }),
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
        'Buy and install one physical or deterrent wildlife control on a field. The economic payback threshold is enforced by default: a below-threshold purchase is refused before cash moves. Scout with scout_wildlife first to see the pressure evidence behind the threshold; pass advisoryOnly=true for research to record the decision without enforcement. Returns cost and the bounded record; efficacy decays and controls expire.',
      inputSchema: schemaWithExtraArgs(
        'install_wildlife_control',
        'field_work',
        {
          advisoryOnly: { type: 'boolean' },
        },
      ),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const controlId = stringArgAny(input, 'controlId', 'control_id');
        if (!isWildlifeControlId(controlId)) {
          return { state, code: 'UNKNOWN_PRODUCT', data: { controlId } };
        }
        const result = installWildlifeControl(
          state,
          fieldId,
          controlId,
          state.clock,
          {
            requireEconomicPayback: input['advisoryOnly'] !== true,
            seed: context?.seed ?? 'farmbench',
          },
        );
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                fieldId,
                controlId,
                costCents: result.costCents,
                targets: WILDLIFE_CONTROLS[controlId].targetIds,
                ...(result.data ?? {}),
              },
            }
          : { state, code: result.code, data: { fieldId, controlId } };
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
        'Report the latest noisy wildlife pressure readings, installed controls and remaining efficacy for a field. With a fresh sighting and no installed controls, also returns economic recommendations for each candidate control. Read-only; returns nulls when the field has never been scouted or protected.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        const installed = field.wildlife?.controls ?? [];
        const seed = context?.seed ?? 'farmbench';
        const pressureStatus = observedWildlifePressureStatus(
          field,
          state.clock,
        );
        const observation = freshWildlifeObservation(field, state.clock);
        const decisionValues =
          observation?.values ??
          (field.wildlife === undefined
            ? undefined
            : wildlifePressure(seed, state.clock, field));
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
            fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed),
            ...(field.wildlife === undefined
              ? {}
              : {
                  activationNotice:
                    'Scouting activates wildlife damage on this field; use controls to reduce the damage factor.',
                }),
            ...(decisionValues !== undefined &&
            !installed.some(
              (control) => controlEfficacy(control, state.clock) > 0,
            )
              ? {
                  recommendations: Object.entries(WILDLIFE_CONTROLS).map(
                    ([controlId, control]) => {
                      const decision = wildlifeTreatmentDecision(
                        control,
                        targetObservedPressure(control, decisionValues),
                        undefined,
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
                    },
                  ),
                }
              : {}),
            controls: installed.map((control) => {
              const profile = isWildlifeControlId(control.controlId)
                ? WILDLIFE_CONTROLS[control.controlId]
                : undefined;
              const decision =
                profile === undefined
                  ? null
                  : wildlifeTreatmentDecision(
                      profile,
                      targetObservedPressure(profile, decisionValues),
                      undefined,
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

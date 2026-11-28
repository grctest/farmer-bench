/** Agent tools for vertebrate crop protection: scouting, controls and status. */
// @lat: [[precision-agronomy#Vertebrate pests]]
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { scoutingCostCents } from '../../engine/scouting.ts';
import {
  controlEfficacy,
  freshWildlifeObservation,
  installWildlifeControl,
  isWildlifeControlId,
  observedWildlifePressureStatus,
  recordWildlifeObservation,
  WILDLIFE_CONTROLS,
  wildlifeObservation,
  wildlifeTreatmentDecision,
} from '../../engine/wildlife.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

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
        'Buy a vertebrate-pest scouting visit for one field. Charges the standard scouting fee, returns a noisy per-species pressure estimate, and appends a bounded wildlife observation. Hidden pressure is never published.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const rawNoise = numberArg(input, 'noiseMultiplier', 1);
        const noiseMultiplier = Number.isFinite(rawNoise)
          ? Math.min(2, Math.max(0.5, rawNoise))
          : 1;
        const costCents = scoutingCostCents(field.acres);
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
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
          data: { fieldId, costCents, values },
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
        'Buy and install one physical or deterrent wildlife control on a field. Returns cost and the bounded record; efficacy decays and controls expire. Pass enforcePayback=true to refuse purchases below the economic threshold.',
      invoke: (state, args) => {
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
          { requireEconomicPayback: input['enforcePayback'] === true },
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
        'Report the latest noisy wildlife pressure readings, installed controls and remaining efficacy for a field. Read-only; returns nulls when the field has never been scouted or protected.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        const wildlife = field.wildlife;
        const pressureStatus = observedWildlifePressureStatus(
          field,
          state.clock,
        );
        return {
          state,
          code: 'OK',
          data: {
            fieldId,
            observedPressure: pressureStatus.pressure,
            observationAgeDays: pressureStatus.observationAgeDays,
            staleObservation: pressureStatus.stale,
            lastObservation:
              freshWildlifeObservation(field, state.clock)?.values ?? null,
            controls: (wildlife?.controls ?? []).map((control) => {
              const profile = isWildlifeControlId(control.controlId)
                ? WILDLIFE_CONTROLS[control.controlId]
                : undefined;
              const decision =
                profile === undefined
                  ? null
                  : wildlifeTreatmentDecision(
                      profile,
                      pressureStatus.pressure ?? 0,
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
                    }),
              };
            }),
          },
        };
      },
    },
  },
];

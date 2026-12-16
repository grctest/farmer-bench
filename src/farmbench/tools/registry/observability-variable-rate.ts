import { soilTestResultAvailable } from '../../engine/soil-test.ts';
import type { ZoneApplicationLogEntry } from '../../engine/spatial-nutrients-spray-health.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { OBS_ERRORS } from '../../engine/zone-observability.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';
import { createLimeVraWorkOrders } from '../registry-work-order-lime.ts';

// @lat: [[tool-domains#Tool domains#Variable-rate application tool#variable_rate_apply entry]]
/** All zone ids on a field, across the realism and management-zone seams. */
function fieldZoneIds(field: FarmState['fields'][number]): readonly string[] {
  const realism = (field.zones ?? []).map((zone) => zone.id);
  const managed = (field.managementZones ?? []).map((zone) => zone.id);
  return [...new Set([...realism, ...managed])];
}

export const variableRateApply: OrderedToolDefinition = {
  order: 16.6,
  tool: {
    name: 'variable_rate_apply',
    domain: 'field_work',
    action: 'variable_rate',
    phase: 'M/A/E',
    description:
      'Persist approved fertilizer per-zone rates as VRA plans feeding per-zone fertilise_field. Lime entries instead create priced, spreader-gated lime work orders from zone pH. zoneRates[] capped at 25; fertilizer plans are idempotent and audited in zoneApplicationLogs[].',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const raw = input['zoneRates'] ?? input['zone_rates'] ?? input['items'];
      if (!Array.isArray(raw) || raw.length === 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'zoneRates', reason: 'zoneRates[] is required' },
        };
      }
      if (raw.length > 25) {
        return {
          state,
          code: 'BATCH_TOO_LARGE',
          data: { count: raw.length, max: 25 },
        };
      }
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field =
        fieldId.length > 0
          ? state.fields.find((field) => field.id === fieldId)
          : undefined;
      if (fieldId.length > 0 && field === undefined) {
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      }
      const results: unknown[] = [];
      // Approved per-zone plans collected for the mutation pass below.
      const approved: {
        fieldId: string;
        zoneId: string;
        productId: string;
        ratePerAcre: number;
        prescriptionIds: string[];
      }[] = [];
      let nextState = state;
      const appliedLimeZones = new Set<string>();
      for (const entry of raw) {
        const rec =
          entry !== null && typeof entry === 'object'
            ? (entry as Record<string, unknown>)
            : {};
        const zoneId =
          typeof rec['zoneId'] === 'string'
            ? rec['zoneId']
            : typeof rec['zone_id'] === 'string'
              ? (rec['zone_id'] as string)
              : '';
        const productId =
          typeof rec['productId'] === 'string'
            ? rec['productId']
            : typeof rec['product_id'] === 'string'
              ? (rec['product_id'] as string)
              : typeof rec['product'] === 'string'
                ? (rec['product'] as string)
                : '';
        const rate =
          typeof rec['ratePerAcre'] === 'number'
            ? rec['ratePerAcre']
            : typeof rec['rate_lb_ac'] === 'number'
              ? (rec['rate_lb_ac'] as number)
              : Number.NaN;
        const scopeField =
          field ??
          state.fields.find((candidateField) =>
            fieldZoneIds(candidateField).includes(zoneId),
          );
        if (zoneId.length === 0 || scopeField === undefined) {
          results.push({
            ok: false,
            code: OBS_ERRORS.zoneNotFound,
            zoneId,
            reason: 'zone does not exist on the scoped field',
          });
          continue;
        }
        const zoneKnown = fieldZoneIds(scopeField).includes(zoneId);
        if (!zoneKnown) {
          results.push({
            ok: false,
            code: OBS_ERRORS.zoneNotFound,
            zoneId,
            fieldId: scopeField.id,
          });
          continue;
        }
        if (productId === 'lime' || productId.startsWith('lime:')) {
          if (productId === 'lime') {
            const duplicateKey = `${scopeField.id}:${zoneId}`;
            if (appliedLimeZones.has(duplicateKey)) {
              results.push({
                ok: false,
                code: 'DUPLICATE_ZONE',
                zoneId,
                fieldId: scopeField.id,
                reason: 'lime may be applied only once per zone in a batch',
              });
              continue;
            }
            appliedLimeZones.add(duplicateKey);
            const limeResult = createLimeVraWorkOrders(
              nextState,
              {
                ...input,
                fieldId: scopeField.id,
                zoneIds: [zoneId],
              },
              context,
            );
            nextState = limeResult.state;
            const orders = asRecord(limeResult.data)['orders'];
            if (!Array.isArray(orders) || orders.length !== 1) {
              results.push({
                ok: false,
                code: 'LIME_VRA_NO_RESULT',
                zoneId,
                fieldId: scopeField.id,
                reason: 'lime work-order planning returned no zone result',
              });
              continue;
            }
            results.push(orders[0]);
            continue;
          }
          results.push({
            ok: false,
            code: 'UNSUPPORTED_PRODUCT',
            zoneId,
            fieldId: scopeField.id,
            productId,
            reason:
              'variable_rate_apply does not settle lime; use apply_lime for a priced, spreader-gated soil pH change',
            redirect: ['apply_lime'],
          });
          continue;
        }
        if (productId.length === 0 || !Number.isFinite(rate) || rate <= 0) {
          results.push({
            ok: false,
            code: 'VALIDATION_ERROR',
            zoneId,
            reason: 'productId and positive ratePerAcre required',
          });
          continue;
        }
        const hasPendingGridTest = (scopeField.soilTests ?? []).some(
          (test) =>
            test.samplingMode === 'precision_grid' &&
            !soilTestResultAvailable(test, state.clock),
        );
        const planned = hasPendingGridTest
          ? []
          : (
              (scopeField.prescriptions ?? []) as readonly {
                id: string;
                zoneId: string;
                productId: string;
              }[]
            ).filter(
              (prescription) =>
                prescription.zoneId === zoneId &&
                prescription.productId === productId,
            );
        approved.push({
          fieldId: scopeField.id,
          zoneId,
          productId,
          ratePerAcre: rate,
          prescriptionIds: planned.map((plan) => plan.id),
        });
        results.push({
          ok: true,
          code: 'OK',
          fieldId: scopeField.id,
          zoneId,
          productId,
          ratePerAcre: rate,
          prescriptionIds: planned.map((plan) => plan.id),
          note:
            planned.length > 0
              ? 'matches planned E prescription; apply via fertilise_field for this zone'
              : 'ad-hoc zone rate; no planned prescription matched',
        });
      }
      const failed = results.filter(
        (result) => (result as { ok?: boolean }).ok === false,
      ).length;
      if (approved.length === 0) {
        return {
          state: nextState,
          code: 'OK',
          data: {
            results,
            summary: { ok: results.length - failed, failed },
            ...(nextState === state ? {} : { mutated: true }),
          },
        };
      }
      // §I VRA mutation: persist approved plans + audit log, idempotently.
      // Deterministic ids keyed by (field, zone, product) make replay a no-op:
      // same rate/day reuses the prescription + log line instead of duplicating.
      const { yearIndex, day } = state.clock;
      const nextFields = nextState.fields.map((candidate) => {
        const mine = approved.filter(
          (candidateField) => candidateField.fieldId === candidate.id,
        );
        if (mine.length === 0) return candidate;
        // Invariant-safe: prescriptions key to managementZones, so mirror
        // realism zones when the legacy mirror is absent.
        const zonesForMirror = (candidate.zones ?? []) as readonly {
          readonly id: string;
          readonly acres: number;
          readonly cropId?: string;
          readonly yieldPotentialPct?: number;
        }[];
        const managementZones =
          candidate.managementZones !== undefined &&
          candidate.managementZones.length > 0
            ? candidate.managementZones
            : zonesForMirror.map((mirrorZone) => ({
                id: mirrorZone.id,
                acres: mirrorZone.acres,
                ...(mirrorZone.cropId === undefined
                  ? {}
                  : { cropId: mirrorZone.cropId }),
                ...(mirrorZone.yieldPotentialPct === undefined
                  ? {}
                  : { yieldPotentialPct: mirrorZone.yieldPotentialPct }),
              }));
        const prescriptions = [...(candidate.prescriptions ?? [])];
        const logs: Record<string, readonly ZoneApplicationLogEntry[]> = {};
        for (const [zoneId, entries] of Object.entries(
          candidate.zoneApplicationLogs ?? {},
        )) {
          logs[zoneId] = [...entries];
        }
        for (const plan of mine) {
          const workOrderId = `VRA-${candidate.id}-${yearIndex}-${day}-${plan.zoneId}-${plan.productId}`;
          const existingIdx = prescriptions.findIndex(
            (prescription) =>
              prescription.zoneId === plan.zoneId &&
              prescription.productId === plan.productId,
          );
          if (existingIdx >= 0) {
            const existing = prescriptions[existingIdx] as {
              readonly id: string;
              readonly zoneId: string;
              readonly productId: string;
              readonly ratePerAcre: number;
              readonly unit: string;
              readonly status: 'planned' | 'applied' | 'failed';
              readonly appliedYearIndex?: number;
              readonly appliedDay?: number;
            };
            const sameDayApplied =
              existing.status === 'applied' &&
              existing.appliedYearIndex === yearIndex &&
              existing.appliedDay === day &&
              existing.ratePerAcre === plan.ratePerAcre;
            if (!sameDayApplied) {
              prescriptions[existingIdx] = {
                ...existing,
                ratePerAcre: plan.ratePerAcre,
                unit: 'lb/ac',
                status: 'applied',
                appliedYearIndex: yearIndex,
                appliedDay: day,
              };
            }
          } else if (
            !prescriptions.some(
              (prescription) =>
                prescription.id === `RX-VRA-${plan.zoneId}-${plan.productId}`,
            )
          ) {
            prescriptions.push({
              id: `RX-VRA-${plan.zoneId}-${plan.productId}`,
              zoneId: plan.zoneId,
              productId: plan.productId,
              ratePerAcre: plan.ratePerAcre,
              unit: 'lb/ac',
              status: 'applied',
              appliedYearIndex: yearIndex,
              appliedDay: day,
            });
          }
          const prior = (logs[plan.zoneId] ?? []) as readonly {
            readonly workOrderId: string;
            readonly ratePerAcre: number;
          }[];
          const replay = prior.some(
            (line) =>
              line.workOrderId === workOrderId &&
              line.ratePerAcre === plan.ratePerAcre,
          );
          if (!replay) {
            const entry: ZoneApplicationLogEntry = {
              zoneId: plan.zoneId,
              fieldId: candidate.id,
              workOrderId,
              productId: plan.productId,
              kind: 'fertilizer',
              ratePerAcre: plan.ratePerAcre,
              rateUnit: 'lb/ac',
              yearIndex,
              day,
            };
            logs[plan.zoneId] = [...(logs[plan.zoneId] ?? []), entry];
          }
        }
        for (const plan of mine) {
          const line = prescriptions.find(
            (prescription) =>
              prescription.zoneId === plan.zoneId &&
              prescription.productId === plan.productId,
          );
          if (line !== undefined) plan.prescriptionIds = [line.id];
        }
        return {
          ...candidate,
          managementZones: managementZones.map((managementZone) => ({
            ...managementZone,
          })),
          prescriptions,
          zoneApplicationLogs: logs,
        };
      });
      const applicationLog = approved.map((plan) => ({
        fieldId: plan.fieldId,
        zoneId: plan.zoneId,
        workOrderId: `VRA-${plan.fieldId}-${yearIndex}-${day}-${plan.zoneId}-${plan.productId}`,
        productId: plan.productId,
        kind: 'fertilizer' as const,
        ratePerAcre: plan.ratePerAcre,
        rateUnit: 'lb/ac',
        yearIndex,
        day,
      }));
      const enriched = (results as Record<string, unknown>[]).map((row) => {
        if ((row as { ok?: boolean }).ok !== true) return row;
        const match = approved.find(
          (candidateField) =>
            candidateField.zoneId === (row as { zoneId?: string }).zoneId &&
            candidateField.productId ===
              (row as { productId?: string }).productId,
        );
        if (match === undefined) return row;
        return { ...row, prescriptionIds: match.prescriptionIds };
      });
      return {
        state: { ...nextState, fields: nextFields },
        code: 'OK',
        data: {
          results: enriched,
          summary: { ok: enriched.length - failed, failed },
          mutated: true,
          applicationLog,
        },
      };
    },
  },
};

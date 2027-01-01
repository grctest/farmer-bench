/** Tools for purchased imagery readings and prescription advice. */

import {
  applyImageryPrescription,
  imageryAdvice,
  imageryAlerts,
  imageryDaysToExpiry,
  imageryExpiry,
  imageryFresh,
  isImageryProductId,
  orderImagery,
} from '../../engine/imagery.ts';
import { infoDate } from '../../engine/info-state.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[crops#Crops and soil#Precision imagery and decision support]]
/** Tool entries for the imagery surface. */
export const imageryToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 155,
    tool: {
      name: 'order_imagery',
      domain: 'field_work',
      action: 'order_imagery',
      phase: 'M/A/E',
      description:
        'Buy one noisy satellite or drone reading for a field. Stores only bounded estimates with confidence; hidden field truth is never published. An installed farm weather station reduces reading noise; soil probes and field sensors do not affect imagery.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const productId = stringArgAny(input, 'productId', 'product_id');
        if (!isImageryProductId(productId)) {
          return { state, code: 'UNKNOWN_PRODUCT', data: { productId } };
        }
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const result = orderImagery(
          state,
          fieldId,
          productId,
          state.clock,
          seed,
        );
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : {
              state,
              code: result.code,
              data: { fieldId, productId, ...(result.data ?? {}) },
            };
      },
    },
  },
  {
    order: 156,
    tool: {
      name: 'apply_imagery_prescription',
      domain: 'field_work',
      action: 'apply_imagery_prescription',
      phase: 'M/A/E',
      description:
        'Turn one fresh imagery reading into per-zone variable irrigation multipliers on a zoned field. Rejected when no management zones exist.',
      invoke: (state, args) => {
        const orderId = stringArgAny(asRecord(args), 'orderId', 'order_id');
        const result = applyImageryPrescription(state, orderId, state.clock);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : {
              state,
              code: result.code,
              data: { orderId, ...(result.data ?? {}) },
            };
      },
    },
  },
  {
    order: 157,
    tool: {
      name: 'get_imagery_status',
      domain: 'field_work',
      action: 'get_imagery_status',
      phase: '*',
      readOnly: true,
      description:
        'Report imagery readings, derived input advice and stale-reading alerts. Optionally scope the read to one field with fieldId. Read-only.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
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
        const today = infoDate(state.clock.yearIndex, state.clock.day);
        const orders = (state.extendedSystems?.imagery?.orders ?? []).filter(
          (order) => fieldId.length === 0 || order.fieldId === fieldId,
        );
        const alerts = imageryAlerts(state).filter(
          (alert) => fieldId.length === 0 || alert.fieldId === fieldId,
        );
        return {
          state,
          code: 'OK' as const,
          data: {
            orders: orders.map((order) => ({
              ...order,
              expiresAt: imageryExpiry(order),
              daysToExpiry: imageryDaysToExpiry(order, today),
              fresh: imageryFresh(order, today),
              advice: imageryAdvice(order),
            })),
            stale: alerts.filter((alert) => (alert.daysToExpiry ?? 0) < 0)
              .length,
            expiringSoon: alerts.filter(
              (alert) => (alert.daysToExpiry ?? 0) >= 0,
            ).length,
            alerts,
            enablingTool: 'order_imagery',
            ...(fieldId.length === 0 ? {} : { fieldId }),
          },
        };
      },
    },
  },
];

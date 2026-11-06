/** Defines agent tools for ordering and managing farm input products. */
import { placeInputOrder } from '../../engine/input-market.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

export const inputsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 51,
    tool: {
      name: 'order_input',
      domain: 'inputs',
      action: 'order_input',
      phase: 'M/A/E',
      description: 'Order a catalog-priced input for next-morning delivery.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const productId = stringArgAny(input, 'product', 'item');
        const quantity = numberArg(
          input,
          'quantity',
          numberArg(input, 'qty', 0),
        );
        const product = context?.catalog?.products.products.find(
          (candidate) => candidate.id === productId,
        );
        if (product === undefined) {
          return { state, code: 'UNKNOWN_ID', data: { productId } };
        }
        const supplierId =
          stringArgAny(input, 'supplier', 'supplier_id') || product.supplier_id;
        const supplier = context?.catalog?.products.supplier_policies.find(
          (candidate) => candidate.id === supplierId,
        );
        if (supplier === undefined) {
          return { state, code: 'UNKNOWN_ID', data: { supplierId } };
        }
        return placeInputOrder(state, product, supplier, quantity);
      },
    },
  },
];

/** Defines agent tools for ordering and managing farm input products. */
import {
  seedProductIdForVariety,
  varietyOrderAvailability,
} from '../../catalog/varieties.ts';
import { placeInputOrder } from '../../engine/input-market.ts';
import { VARIETIES } from '../../engine/varieties.ts';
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
        const varietyId = stringArgAny(
          input,
          'variety',
          'varietyId',
          'variety_id',
        );
        let orderedProduct = product;
        if (varietyId.length > 0) {
          if (product.category !== 'seed') {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                productId,
                varietyId,
                reason: 'variety ordering applies only to seed products',
              },
            };
          }
          const catalogVariety = context?.catalog?.varieties.varieties.find(
            (candidate) => candidate.id === varietyId,
          );
          const engineVariety = VARIETIES.find(
            (candidate) => candidate.id === varietyId,
          );
          if (catalogVariety === undefined && engineVariety === undefined) {
            return { state, code: 'UNKNOWN_ID', data: { varietyId } };
          }
          const seedCropId = product.id.replace(/^seed-/, '');
          const varietyCropId =
            catalogVariety?.crop_id ?? engineVariety?.cropId ?? '';
          if (
            varietyCropId !== seedCropId &&
            !(seedCropId === 'corn_early' && varietyCropId === 'corn')
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                productId,
                varietyId,
                reason: 'variety crop does not match the seed product',
              },
            };
          }
          const availability = varietyOrderAvailability({
            varietyId,
            orderDay: state.clock.day,
          });
          if (!availability.available) {
            return {
              state,
              code: 'STOCK_OUT',
              data: { varietyId, note: availability.note },
            };
          }
          const premiumPct =
            catalogVariety !== undefined
              ? catalogVariety.seed_cost_premium_pct
              : ((engineVariety?.seedCostCentsPerAcre ?? 10_000) / 10_000 - 1) *
                100;
          orderedProduct = {
            ...product,
            id: seedProductIdForVariety(product.id, varietyId),
            name: `${product.name} (${varietyId})`,
            base_price: {
              ...product.base_price,
              amount_cents: Math.max(
                1,
                Math.round(
                  product.base_price.amount_cents *
                    (1 + (premiumPct - availability.discountPct) / 100),
                ),
              ),
            },
          };
        }
        const deliveryDayValue =
          input.deliveryDay ?? input.delivery_day ?? input.deliverDay;
        const result = placeInputOrder(
          state,
          orderedProduct,
          supplier,
          quantity,
          {
            ...(typeof deliveryDayValue === 'number'
              ? { deliveryDay: Math.trunc(deliveryDayValue) }
              : {}),
          },
        );
        return varietyId.length === 0
          ? result
          : {
              ...result,
              data: {
                ...asRecord(result.data),
                varietyId,
                productId: orderedProduct.id,
                varietyAvailability: varietyOrderAvailability({
                  varietyId,
                  orderDay: state.clock.day,
                }),
              },
            };
      },
    },
  },
  {
    order: 51.1,
    tool: {
      name: 'mix_tmr',
      domain: 'inputs',
      action: 'mix_tmr',
      phase: 'M/A/E',
      description:
        'Mix a total mixed ration from grain + protein + mineral lots into tmr-ration (dairy top-dress: +10% milk for 7 days when fed).',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const components: { lotId: string; quantityKg: number }[] = [];
        for (const [lotKey, qtyKey] of [
          ['grainLotId', 'grainKg'],
          ['proteinLotId', 'proteinKg'],
          ['mineralLotId', 'mineralKg'],
        ] as const) {
          const lotId = stringArgAny(input, lotKey, lotKey.toLowerCase());
          const qty = numberArg(
            input,
            qtyKey,
            numberArg(input, qtyKey.toLowerCase(), 0),
          );
          if (lotId.length > 0 && qty > 0) {
            components.push({ lotId, quantityKg: qty });
          }
        }
        if (components.length < 2) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'mix_tmr needs at least grain and protein lots' },
          };
        }
        const products = context?.catalog?.products.products ?? [];
        let totalKg = 0;
        let grainKg = 0;
        let totalValueCents = 0;
        for (const component of components) {
          const lot = state.inventory.find(
            (candidate) => candidate.id === component.lotId,
          );
          const product = products.find(
            (candidate) => candidate.id === lot?.productId,
          );
          if (
            lot === undefined ||
            product === undefined ||
            product.category !== 'feed' ||
            lot.unit !== 'kg' ||
            !Number.isSafeInteger(component.quantityKg) ||
            component.quantityKg <= 0 ||
            component.quantityKg > lot.quantity + 1e-9
          ) {
            return {
              state,
              code: 'INSUFFICIENT_INVENTORY',
              data: { lotId: component.lotId },
            };
          }
          totalKg += component.quantityKg;
          if (
            lot.productId === 'cattle-grain' ||
            lot.productId === 'layer-ration'
          ) {
            grainKg += component.quantityKg;
          }
          totalValueCents +=
            lot.quantity <= component.quantityKg + 1e-9
              ? lot.valueCents
              : Math.round(
                  (lot.valueCents * component.quantityKg) / lot.quantity,
                );
        }
        if (totalKg <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'mix quantities must be positive' },
          };
        }
        const grainShare = grainKg / totalKg;
        if (grainShare < 0.4 || grainShare > 0.85) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              grainShare,
              reason: 'grain must be 40-85% of the mix by weight',
            },
          };
        }
        const takeByLot = new Map<string, number>();
        for (const component of components) {
          takeByLot.set(
            component.lotId,
            (takeByLot.get(component.lotId) ?? 0) + component.quantityKg,
          );
        }
        const inventory = state.inventory
          .map((lot) => {
            const take = takeByLot.get(lot.id) ?? 0;
            if (take <= 1e-9) return lot;
            const valueTaken =
              lot.quantity <= take + 1e-9
                ? lot.valueCents
                : Math.round((lot.valueCents * take) / lot.quantity);
            return {
              ...lot,
              quantity: lot.quantity - take,
              valueCents: lot.valueCents - valueTaken,
            };
          })
          .filter((lot) => lot.quantity > 1e-9);
        const lotId = `TMR-${state.clock.yearIndex}-${state.clock.day}-${state.ledger.postings.length + 1}`;
        return {
          state: {
            ...state,
            inventory: [
              ...inventory,
              {
                id: lotId,
                productId: 'tmr-ration',
                quantity: Math.round(totalKg),
                unit: 'kg',
                valueCents: totalValueCents,
              },
            ],
          },
          code: 'OK',
          data: {
            lotId,
            productId: 'tmr-ration',
            quantityKg: Math.round(totalKg),
            grainShare,
            valueCents: totalValueCents,
          },
        };
      },
    },
  },
];

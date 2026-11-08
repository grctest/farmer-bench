/** Defines agent tools for commodity sales, market information, and contracts. */

import { contractorRate } from '../../engine/commercial-helpers.ts';
import {
  elevatorDryingFeeCents,
  elevatorScaleShrink,
  elevatorSettlementCents,
} from '../../engine/elevator.ts';
import {
  bulkDiscountCents,
  inputAvailability,
} from '../../engine/input-market.ts';
import { signForwardContract } from '../../engine/marketing-contracts.ts';
import {
  createMarketState,
  marketPrice,
  sellSpot,
} from '../../engine/markets.ts';
import { transactionRoundTripLossCents } from '../../engine/operational-rule-helpers.ts';
import {
  cleanoutComplete,
  contaminationDowngrade,
  contractSettlementCents,
  identityPreservedSettlementCents,
  offTypeToleranceMet,
} from '../../engine/specialty-contracts.ts';
import { sellLivestockProduct } from '../registry-livestock.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

export const marketsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 22,
    tool: {
      name: 'sell_spot',
      domain: 'markets',
      action: 'sell_spot',
      phase: 'E',
      description:
        'Sell at the engine-controlled elevator spot quote; crop-specific drying fees and scale shrink may apply, and severe moisture may be rejected.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const crop = stringArg(input, 'crop');
        if (input.priceCents !== undefined) {
          return {
            state,
            code: 'INVALID_SALE',
            data: {
              field: 'priceCents',
              reason: 'spot price is engine-controlled',
            },
          };
        }
        const quantity = numberArg(
          input,
          'quantity',
          numberArg(input, 'qty', 0),
        );
        const marketCrop = crop === 'corn_early' ? 'corn' : crop;
        const quote = marketPrice(
          state.market ?? createMarketState(),
          marketCrop,
        );
        const cropDefinition = context?.catalog?.crops.crops.find(
          (candidate) => candidate.id === crop,
        );
        const price =
          quote > 0 ? quote : (cropDefinition?.base_price?.amount_cents ?? 0);
        if (price <= 0) {
          return {
            state,
            code: 'INVALID_SALE',
            data: { crop, reason: 'no current spot quote is available' },
          };
        }
        try {
          const lot = state.inventory.find(
            (candidate) =>
              candidate.productId === crop && candidate.quantity > 0,
          );
          const handlingProfile = context?.catalog?.grainHandling.profiles.find(
            (profile) =>
              profile.crop_id === crop || profile.crop_id === marketCrop,
          );
          const dryingGate = handlingProfile?.elevator_drying_gate_pct;
          const severeMoistureGate =
            handlingProfile?.elevator_severe_moisture_pct;
          const dryingFeeRate =
            handlingProfile?.elevator_drying_fee_cents_per_bu_per_point;
          const scaleShrinkRate =
            handlingProfile?.elevator_shrink_pct_per_moisture_point;
          if (
            lot !== undefined &&
            lot.unit === 'bu' &&
            (handlingProfile?.handling_class === 'grain' ||
              handlingProfile?.handling_class === 'oilseed') &&
            typeof lot.moisturePct === 'number' &&
            typeof severeMoistureGate === 'number' &&
            lot.moisturePct > severeMoistureGate
          ) {
            return {
              state,
              code: 'ELEVATOR_REJECTED',
              data: {
                crop,
                moisturePct: lot.moisturePct,
                severeMoistureGatePct: severeMoistureGate,
              },
            };
          }
          const dryingFeeStatus =
            lot === undefined
              ? 'unavailable'
              : lot.unit !== 'bu' ||
                  (handlingProfile?.handling_class !== 'grain' &&
                    handlingProfile?.handling_class !== 'oilseed')
                ? 'not_applicable'
                : lot.moisturePct === undefined ||
                    lot.moisturePct === null ||
                    typeof dryingGate !== 'number'
                  ? 'unavailable'
                  : lot.moisturePct > dryingGate
                    ? 'charged'
                    : 'not_required';
          const dryingFeeCents =
            dryingFeeStatus === 'charged' &&
            lot !== undefined &&
            typeof lot.moisturePct === 'number' &&
            typeof dryingGate === 'number'
              ? elevatorDryingFeeCents(
                  quantity,
                  lot.moisturePct,
                  dryingGate,
                  dryingFeeRate === null || dryingFeeRate === undefined
                    ? null
                    : (dryingFeeRate.min + dryingFeeRate.max) / 2,
                )
              : 0;
          const scaleSettlement =
            lot !== undefined &&
            lot.unit === 'bu' &&
            (handlingProfile?.handling_class === 'grain' ||
              handlingProfile?.handling_class === 'oilseed') &&
            typeof lot.moisturePct === 'number' &&
            typeof dryingGate === 'number'
              ? elevatorScaleShrink(
                  quantity,
                  lot.moisturePct,
                  dryingGate,
                  scaleShrinkRate === null || scaleShrinkRate === undefined
                    ? null
                    : (scaleShrinkRate.min + scaleShrinkRate.max) / 2,
                )
              : {
                  grossQuantityBu: quantity,
                  paidQuantityBu: quantity,
                  shrinkQuantityBu: 0,
                  shrinkPct: 0,
                };
          const result = sellSpot(
            state,
            crop,
            quantity,
            price,
            state.clock,
            dryingFeeCents,
            scaleSettlement.paidQuantityBu,
          );
          return {
            state: result.state,
            code: 'OK',
            data: {
              priceCentsPerUnit: price,
              grossQuantity: quantity,
              paidQuantity: result.paidQuantity,
              scaleShrinkQuantity: result.scaleShrinkQuantity,
              scaleShrinkPct: result.scaleShrinkPct,
              grossRevenueCents: result.grossRevenueCents,
              dryingFeeCents: result.dryingFeeCents,
              dryingFeeStatus,
              revenueCents: result.revenueCents,
            },
          };
        } catch (error) {
          return {
            state,
            code: 'INVALID_SALE',
            data: { message: (error as Error).message },
          };
        }
      },
    },
  },
  {
    order: 33,
    tool: {
      name: 'settle_specialty_contract',
      domain: 'markets',
      action: 'settle_specialty',
      phase: 'M/A/E',
      description: 'Settle a specialty contract.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const quantity = numberArg(input, 'quantity', 0);
        const price = numberArg(input, 'priceCentsPerUnit', 0);
        const amount = contractSettlementCents(
          quantity,
          price,
          numberArg(input, 'discountCents', 0),
        );
        const grade = contaminationDowngrade(
          stringArg(input, 'grade') || 'grade_1',
          input.contaminated === true,
        );
        const ipSettlementCents = identityPreservedSettlementCents({
          quantityBu: quantity,
          commodityPriceCentsPerBu: price,
          ipPremiumCentsPerBu: numberArg(input, 'ipPremiumCentsPerBu', 0),
          passedSpec: input.passedSpec === true,
        });
        const cleanoutMet = cleanoutComplete(
          numberArg(input, 'cleanoutHoursLogged', 0),
          numberArg(input, 'cleanoutHoursRequired', 0),
        );
        const offTypeMet = offTypeToleranceMet(
          numberArg(input, 'offTypePct', 0),
        );
        return {
          state,
          code: 'OK',
          data: {
            settlementCents: amount,
            grade,
            ipSettlementCents,
            cleanoutMet,
            offTypeMet,
          },
        };
      },
    },
  },
  {
    order: 37,
    tool: {
      name: 'settle_elevator',
      domain: 'markets',
      action: 'settle_elevator',
      phase: 'M/A/E',
      description: 'Settle an elevator ticket.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const amount = elevatorSettlementCents(
          numberArg(input, 'quantityBu', 0),
          numberArg(input, 'priceCentsPerBu', 0),
          numberArg(input, 'discountCents', 0),
          numberArg(input, 'dryingCents', 0),
        );
        return { state, code: 'OK', data: { settlementCents: amount } };
      },
    },
  },
  {
    order: 38,
    tool: {
      name: 'get_contractor_rate',
      domain: 'markets',
      action: 'get_contractor_rate',
      phase: '*',
      description: 'Return contractor rate.',
      invoke: (state, args) => {
        const input = asRecord(args);
        try {
          const rate = contractorRate(
            numberArg(input, 'baseCents', 0),
            numberArg(input, 'remainingCapacityPct', 0),
          );
          return { state, code: 'OK', data: { rateCents: rate } };
        } catch (error) {
          return {
            state,
            code: 'CONTRACTOR_UNAVAILABLE',
            data: { message: (error as Error).message },
          };
        }
      },
    },
  },
  {
    order: 42,
    tool: {
      name: 'get_transaction_friction',
      domain: 'markets',
      action: 'get_friction',
      phase: '*',
      description: 'Return round-trip loss.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const loss = transactionRoundTripLossCents(
          numberArg(input, 'buyCents', 0),
          numberArg(input, 'sellCents', 0),
          numberArg(input, 'feesCents', 0),
        );
        return { state, code: 'OK', data: { lossCents: loss } };
      },
    },
  },
  {
    order: 49,
    tool: {
      name: 'place_limit_order',
      domain: 'markets',
      action: 'place_limit',
      phase: 'M/A/E',
      description: 'Place a limit order.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const item = {
          id: `SCHED-${state.scheduled.length + 1}`,
          dueDay: numberArg(input, 'expiresDay', state.clock.day),
          kind: 'limit_order',
          amountCents: numberArg(input, 'priceCents', 0),
        };
        return {
          state: { ...state, scheduled: [...state.scheduled, item] },
          code: 'OK',
          data: item,
        };
      },
    },
  },
  {
    order: 50,
    tool: {
      name: 'sign_marketing_contract',
      domain: 'markets',
      action: 'sign_contract',
      phase: 'M/A/E',
      description:
        'Sign an engine-priced crop contract with the selected buyer delivery slot.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const cropId = stringArg(input, 'crop');
        const crop = context?.catalog?.crops.crops.find(
          (candidate) => candidate.id === cropId,
        );
        if (crop === undefined || crop.base_price === null) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              crop: cropId,
              reason: 'crop has no contract price profile',
            },
          };
        }
        const buyer = stringArgAny(input, 'buyer', 'buyerId');
        const channel = context?.catalog?.markets.channels.find(
          (candidate) =>
            candidate.id === buyer &&
            (candidate.crop_ids.includes(cropId) ||
              candidate.crop_ids.includes('*')),
        );
        if (channel === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              buyer,
              crop: cropId,
              reason: 'buyer does not offer a contract for this crop',
            },
          };
        }
        const requestedSlot = input.deliverySlot ?? input.delivery_slot;
        const deliverySlot =
          requestedSlot === undefined
            ? channel.delivery_slots[0]
            : requestedSlot;
        if (deliverySlot !== 'morning' && deliverySlot !== 'afternoon') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              buyer: channel.id,
              deliverySlot: requestedSlot,
              reason: 'buyer has no supported delivery slot for this contract',
            },
          };
        }
        if (!channel.delivery_slots.includes(deliverySlot)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              buyer: channel.id,
              deliverySlot,
              reason: 'buyer does not offer this delivery slot',
            },
          };
        }
        const type = input.type ?? 'forward';
        if (
          (type !== 'forward' && type !== 'deferred_pay') ||
          input.price !== undefined ||
          input.priceCents !== undefined
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason:
                'contract type must be forward or deferred_pay; prices are engine-set',
            },
          };
        }
        return signForwardContract(state, {
          type,
          cropId,
          buyer: channel.id,
          quantity: numberArg(input, 'qty', numberArg(input, 'quantity', 0)),
          unit: crop.base_price.unit,
          basePriceCentsPerUnit: crop.base_price.amount_cents,
          deliveryDay: numberArg(
            input,
            'deliveryDay',
            numberArg(input, 'delivery_day', 0),
          ),
          deliverySlot,
          ...(type === 'deferred_pay'
            ? {
                paymentDay: numberArg(
                  input,
                  'paymentDay',
                  numberArg(input, 'payment_day', 0),
                ),
              }
            : {}),
        });
      },
    },
  },
  {
    order: 52,
    tool: {
      name: 'sell_product',
      domain: 'markets',
      action: 'sell_product',
      phase: 'M/A/E',
      description:
        'Sell livestock products at catalog prices; extracted honey can use a seasonal auction channel.',
      invoke: (state, args, context) =>
        sellLivestockProduct(state, args, context),
    },
  },
  {
    order: 62,
    tool: {
      name: 'place_limit_order',
      domain: 'markets',
      action: 'place_limit',
      phase: 'M/A/E',
      description: 'Place a limit order.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const item = {
          id: `LIMIT-${state.scheduled.length + 1}`,
          dueDay: numberArg(input, 'expiresDay', state.clock.day),
          kind: 'limit_order',
          amountCents: numberArg(input, 'priceCents', 0),
        };
        return {
          state: { ...state, scheduled: [...state.scheduled, item] },
          code: 'OK',
          data: item,
        };
      },
    },
  },
  {
    order: 63,
    tool: {
      name: 'buy_futures',
      domain: 'markets',
      action: 'buy_futures',
      phase: 'M/A/E',
      description: 'Open a futures position.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const item = {
          id: `FUTURES-${state.scheduled.length + 1}`,
          dueDay: numberArg(input, 'deliveryDay', state.clock.day),
          kind: 'futures',
          amountCents: numberArg(input, 'qty', 0),
        };
        return {
          state: { ...state, scheduled: [...state.scheduled, item] },
          code: 'OK',
          data: item,
        };
      },
    },
  },
  {
    order: 64,
    tool: {
      name: 'close_position',
      domain: 'markets',
      action: 'close_position',
      phase: 'M/A/E',
      description: 'Close a futures position.',
      invoke: (state, args) => {
        const input = asRecord(args);
        return {
          state,
          code: 'OK',
          data: { positionId: stringArg(input, 'positionId') },
        };
      },
    },
  },
  {
    order: 66,
    tool: {
      name: 'send_to_processing',
      domain: 'markets',
      action: 'process',
      phase: 'M/A/E',
      description: 'Send livestock to processing.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const species = stringArg(input, 'species');
        const headCount = numberArg(input, 'headCount', 0);
        if (!Number.isSafeInteger(headCount) || headCount <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { headCount },
          };
        }
        const herdIndex = state.livestock.findIndex(
          (herd) => herd.speciesId === species && herd.head >= headCount,
        );
        if (herdIndex < 0) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { species, headCount },
          };
        }
        const herd = state.livestock[herdIndex];
        if (herd === undefined) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { species, headCount },
          };
        }
        const livestock = [...state.livestock];
        const remainingHead = herd.head - headCount;
        if (remainingHead <= 0) {
          livestock.splice(herdIndex, 1);
        } else {
          livestock[herdIndex] = { ...herd, head: remainingHead };
        }
        const item = {
          id: `PROC-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}`,
          dueDay: state.clock.day + 14,
          kind: 'processing',
          amountCents: null,
          dueYearIndex: state.clock.yearIndex,
          productId: species,
          quantity: headCount,
          unit: 'head',
        };
        return {
          state: {
            ...state,
            livestock,
            scheduled: [...state.scheduled, item],
          },
          code: 'OK',
          data: { species, headCount, scheduledId: item.id },
        };
      },
    },
  },
  {
    order: 74,
    tool: {
      name: 'get_input_market',
      domain: 'markets',
      action: 'get_input_market',
      phase: '*',
      description: 'Return input market availability and discounts.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const available = inputAvailability(
          numberArg(input, 'stock', 0),
          numberArg(input, 'requested', 0),
          numberArg(input, 'reputation', 1),
        );
        const discount = bulkDiscountCents(
          numberArg(input, 'unitPriceCents', 0),
          numberArg(input, 'quantity', 0),
          numberArg(input, 'threshold', 0),
          numberArg(input, 'discountRate', 0),
        );
        return {
          state,
          code: 'OK',
          data: { available, discountCents: discount },
        };
      },
    },
  },
];

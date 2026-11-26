/** Defines agent tools for ordering and managing farm input products. */

import {
  applyPremiumMultiplier,
  seedProductIdForVariety,
  varietyOrderAvailability,
} from '../../catalog/varieties.ts';
import { uniqueNoticeId } from '../../core/ids.ts';
import {
  cancelInputOrder,
  placeInputOrder,
  refugeOrderGate,
  relicenseSeedLot,
  supplierRequiresCashOnDelivery,
} from '../../engine/input-market.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { stewardshipAudit } from '../../engine/specialty-contracts.ts';
import type { SeedStorageCondition } from '../../engine/state/foundation-seams.ts';
import type { SupplyShockRecordState } from '../../engine/state/types.ts';
import { activeRationingShock } from '../../engine/supply-shocks.ts';
import { VARIETIES } from '../../engine/varieties.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[tool-catalog#Tool catalog#Markets and logistics]]
/** Shared inputs tool entries constant used across inputs calculations. */
export const inputsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 51,
    tool: {
      name: 'order_input',
      domain: 'inputs',
      action: 'order_input',
      phase: 'M/A/E',
      description:
        'Order a catalog-priced input for next-morning delivery. The result reports dueDay/dueYearIndex and etaTick; inventory arrives on the morning delivery tick, so do not plant before that day.',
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
                applyPremiumMultiplier(
                  product.base_price.amount_cents,
                  premiumPct - availability.discountPct,
                ),
              ),
            },
          };
        }
        const deliveryDayValue =
          input['deliveryDay'] ?? input['delivery_day'] ?? input['deliverDay'];
        // named seed-lot options. Certified dealer seed is the
        // default; savedSeed mints an uncertified bin-run lot at cleaning
        // cost, and germTested stamps a current germination test on it.
        const savedSeedRaw =
          input['savedSeed'] ?? input['saved_seed'] ?? input['farmSaved'];
        const savedSeed =
          savedSeedRaw === true ||
          savedSeedRaw === 'true' ||
          savedSeedRaw === 1;
        const germTestedRaw = input['germTested'] ?? input['germ_tested'];
        const germTested =
          germTestedRaw === true ||
          germTestedRaw === 'true' ||
          germTestedRaw === 1;
        const traitRaw = input['traitLicensed'] ?? input['trait_licensed'];
        const traitLicensed =
          traitRaw === undefined
            ? undefined
            : traitRaw === true || traitRaw === 'true' || traitRaw === 1;
        const germinationRaw =
          input['germinationPct'] ?? input['germination_pct'];
        const storageRaw =
          input['storageCondition'] ?? input['storage_condition'];
        const harvestYearRaw = input['harvestYear'] ?? input['harvest_year'];
        // Refuge attestation for trait seed orders (checked, not blocked).
        const refugeAcresRaw =
          input['refugeAcres'] ?? input['refuge_acres'] ?? input['refuge'];
        const refugeTotalRaw =
          input['refugeTotalAcres'] ??
          input['refuge_total_acres'] ??
          input['totalAcres'] ??
          input['total_acres'];
        const refugeAcres =
          typeof refugeAcresRaw === 'number' ? refugeAcresRaw : undefined;
        const refugeTotal =
          typeof refugeTotalRaw === 'number' ? refugeTotalRaw : undefined;
        if (
          (refugeTotal !== undefined &&
            (!Number.isFinite(refugeTotal) || refugeTotal <= 0)) ||
          (refugeAcres !== undefined &&
            (!Number.isFinite(refugeAcres) ||
              refugeAcres < 0 ||
              (refugeTotal !== undefined && refugeAcres > refugeTotal)))
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason:
                'refugeTotalAcres must be greater than 0 and refugeAcres must be within [0, refugeTotalAcres]',
              enablingTool: 'order_input',
              acceptedBand: {
                minRefugeAcres: 0,
                maxRefugeAcres: refugeTotal ?? null,
                minTotalAcresExclusive: 0,
              },
              refugeAcres,
              refugeTotalAcres: refugeTotal,
            },
          };
        }
        if (orderedProduct.category === 'seed') {
          const refugeGate = refugeOrderGate(state, orderedProduct.id, {
            ...(refugeAcres === undefined ? {} : { refugeAcres }),
            ...(refugeTotal === undefined
              ? {}
              : { refugeTotalAcres: refugeTotal }),
          });
          if (refugeGate.code !== 'OK') {
            return {
              state,
              code: refugeGate.code,
              data: {
                productId: orderedProduct.id,
                ...(refugeGate.data as Record<string, unknown>),
              },
            };
          }
        }
        const seedLotArgs = {
          ...(savedSeed ? { savedSeed: true as const } : {}),
          ...(typeof germinationRaw === 'number'
            ? { germinationPct: germinationRaw }
            : {}),
          ...(typeof input['vigor'] === 'number'
            ? { vigor: input['vigor'] }
            : {}),
          ...(typeof input['purity'] === 'number'
            ? { purity: input['purity'] }
            : {}),
          ...(typeof storageRaw === 'string'
            ? { storageCondition: storageRaw as SeedStorageCondition }
            : {}),
          ...(typeof harvestYearRaw === 'number'
            ? { harvestYear: harvestYearRaw }
            : {}),
          ...(traitLicensed === undefined ? {} : { traitLicensed }),
          ...(germTested ? { germTested: true as const } : {}),
        };
        const hasSeedLotArgs = Object.keys(seedLotArgs).length > 0;
        if (hasSeedLotArgs && product.category !== 'seed') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              productId,
              reason: 'seed-lot options apply only to seed products',
            },
          };
        }
        // Cash-on-delivery gate: a supplier that requires COD below rating
        // C refuses credit to C/D-rated farms with a distinct code. The
        // rating rides the applications seam (default B).
        const codRatingRaw = (state.programsState?.applications ?? []).find(
          (entry) => entry.startsWith('credit_rating:'),
        );
        const codRating =
          codRatingRaw === 'credit_rating:C' ||
          codRatingRaw === 'credit_rating:D'
            ? codRatingRaw.slice('credit_rating:'.length)
            : 'B';
        const codBelow =
          supplier.cash_on_delivery_below_rating === 'C'
            ? ('C' as const)
            : null;
        const codRequired = supplierRequiresCashOnDelivery(
          codRating === 'D' ? 'D' : codRating === 'C' ? 'C' : 'B',
          codBelow,
        );
        const result = placeInputOrder(
          state,
          orderedProduct,
          supplier,
          quantity,
          {
            ...(typeof deliveryDayValue === 'number'
              ? { deliveryDay: Math.trunc(deliveryDayValue) }
              : {}),
            ...(typeof input['supplierStockUnits'] === 'number'
              ? { supplierStockUnits: Math.trunc(input['supplierStockUnits']) }
              : typeof input['supplierStock'] === 'number'
                ? { supplierStockUnits: Math.trunc(input['supplierStock']) }
                : {}),
            ...(refugeAcres === undefined ? {} : { refugeAcres }),
            ...(refugeTotal === undefined
              ? {}
              : { refugeTotalAcres: refugeTotal }),
            ...(typeof context?.seed === 'string'
              ? { seed: context.seed }
              : {}),
            ...(hasSeedLotArgs ? seedLotArgs : {}),
          },
        );
        if (result.code === 'INSUFFICIENT_FUNDS' && codRequired) {
          return {
            ...result,
            code: 'COD_REQUIRED',
            data: {
              ...asRecord(result.data),
              codRequired: true,
            },
          };
        }
        // ETA-revision notice: only a short fill (shock rationing or a stock
        // cap) earns a revised ETA; the neutral 100% rationing cap does not.
        const orderData = asRecord(result.data);
        const rationingPct = orderData['rationingPct'];
        const requestedQuantity = orderData['requestedQuantity'];
        const fulfilledQuantity = orderData['fulfilledQuantity'];
        const shortFill =
          (typeof rationingPct === 'number' && rationingPct < 100) ||
          (typeof requestedQuantity === 'number' &&
            typeof fulfilledQuantity === 'number' &&
            fulfilledQuantity < requestedQuantity);
        if (
          (result.code === 'OK' || result.code === 'PARTIAL_FILL') &&
          shortFill
        ) {
          const shockName = activeRationingShock(
            state.supplyShocks?.records,
            { yearIndex: state.clock.yearIndex, day: state.clock.day },
            orderedProduct.category as SupplyShockRecordState['category'],
            orderedProduct.id,
          )?.shockId;
          const etaTick = orderData['etaTick'];
          return {
            ...result,
            state: {
              ...result.state,
              notices: [
                ...result.state.notices,
                {
                  id: uniqueNoticeId(
                    `NOTICE-INPUT-ETA-${state.clock.yearIndex}-${state.clock.day}`,
                    result.state.notices,
                  ),
                  day: result.state.clock.day,
                  yearIndex: result.state.clock.yearIndex,
                  phase: result.state.clock.phase,
                  code: 'INPUT_ETA_REVISED',
                  message: `Order rationed${shockName === undefined ? '' : ` by ${shockName}`}; revised delivery ETA tick ${String(etaTick)}`,
                },
              ],
            },
          };
        }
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
    order: 51.2,
    tool: {
      name: 'cancel_input_order',
      domain: 'inputs',
      action: 'cancel_input_order',
      phase: 'M/A/E',
      description:
        'Cancel a scheduled input order. Refunds the prepaid total less the seed restocking fee (deposit share); other categories refund in full.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const orderId = stringArgAny(input, 'orderId', 'order_id', 'order');
        if (orderId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'orderId is required' },
          };
        }
        return cancelInputOrder(state, orderId);
      },
    },
  },
  {
    order: 51.15,
    tool: {
      name: 'relicense_seed',
      domain: 'inputs',
      action: 'relicense_seed',
      phase: 'M/A/E',
      description:
        'Clear the licence breach on farm-saved trait seed so it can be planted. Requires a recorded licensing receipt on state and charges the published stewardship fine; call this tool with the inventory seedLotId.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const seedLotId = stringArgAny(input, 'seedLotId', 'seed_lot_id');
        if (seedLotId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'seedLotId is required' },
          };
        }
        const index = state.inventory.findIndex(
          (candidate) => candidate.id === seedLotId,
        );
        const lot = state.inventory[index];
        if (lot === undefined || lot.seedLot === undefined) {
          return { state, code: 'UNKNOWN_ID', data: { seedLotId } };
        }
        const applications = state.programsState?.applications ?? [];
        const receiptKey = `seed_receipt:${seedLotId}`;
        if (!applications.includes(receiptKey)) {
          return {
            state,
            code: 'LICENCE_REQUIRED',
            data: {
              seedLotId,
              requiredReceipt: receiptKey,
              enablingTool: 'order_input',
            },
          };
        }
        const fineCents = stewardshipAudit(true).fineCents;
        if (fineCents > state.finance.cashCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { seedLotId, requiredCents: fineCents },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Trait seed licence fine: ${seedLotId}`,
          [
            {
              accountId: 'losses',
              direction: 'debit',
              amountCents: fineCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: fineCents,
            },
          ],
        );
        const inventory = [...state.inventory];
        inventory[index] = {
          ...lot,
          seedLot: relicenseSeedLot(lot.seedLot),
          specialtyIdentity: {
            ...(lot.specialtyIdentity ?? {}),
            licensingReceipt: receiptKey,
          } as NonNullable<typeof lot.specialtyIdentity>,
        };
        return {
          state: {
            ...state,
            inventory,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          },
          code: 'OK',
          data: { seedLotId, traitLicensed: true, fineCents },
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

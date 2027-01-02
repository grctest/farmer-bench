/** Defines agent tools for ordering and managing farm input products. */

import {
  type CropDefinition,
  findCropDefinition,
} from '../../catalog/crops.ts';
import { seedCostCentsPerAcre } from '../../catalog/economics.ts';
import { seedPopulationForCrop } from '../../catalog/seed-populations.ts';
import {
  seedProductIdForVariety,
  varietyOrderAvailability,
  varietyOrderDemandIndex,
} from '../../catalog/varieties.ts';
import { uniqueNoticeId } from '../../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../../core/rng.ts';
import {
  calibrationOverdue,
  tmrCalibrationDebitPct,
} from '../../engine/calibration.ts';
import {
  cancelInputOrder,
  placeInputOrder,
  refugeOrderGate,
  relicenseSeedLot,
  type SeedTreatmentCharge,
  supplierRequiresCashOnDelivery,
} from '../../engine/input-market.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postLedgerEntry,
} from '../../engine/ledger.ts';
import {
  feedSafetyAssay,
  isLotQuarantined,
} from '../../engine/livestock-depth.ts';
import {
  applyMachineWear,
  BREAKDOWN_REPAIR_CONDITION_GAIN,
  breakdownHazard,
  COLD_WEAR_MULTIPLIER,
  coldStartFailureRisk,
  dayOrdinal,
  dieselQuoteCentsPerL,
  freezingForState,
  FUEL_RESERVE_LOW_ALERT_CODE,
  FUEL_TANK_RESERVE_L,
  fuelBurnAgainstReserve,
  fuelBurnPriceCentsPerL,
  isPeakRepairSeason,
  type MachineWeatherContext,
  machineDelivered,
  machineFuelBurnL,
  machineGrounded,
  machineLayUpActive,
  machineRepairQuote,
  machineServiceOverdue,
  machineWorkRateFactor,
  readyTickAfterDays,
  rollBreakdown,
  terrainFuelUplift,
} from '../../engine/machinery.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
import { ownerDailyHourCeiling, recordOperatorHoursWorked, updateWorkerDay } from '../../engine/labor.ts';
import { getInputSupplierReputationScore } from '../../engine/reputation.ts';
import { amendmentPriceCentsPerAcre } from '../../engine/soil-amendments.ts';
import { stewardshipAudit } from '../../engine/specialty-contracts.ts';
import type { SeedStorageCondition } from '../../engine/state/foundation-seams.ts';
import type { SupplyShockRecordState } from '../../engine/state/types.ts';
import { activeRationingShock } from '../../engine/supply-shocks.ts';
import { VARIETIES } from '../../engine/varieties.ts';
import {
  READ_ONLY_IGNORED_ARG_KEYS,
  toolArgSchema,
} from '../input-schema-fallbacks.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

function inputActionSchema(
  name: string,
  extras: Readonly<Record<string, Record<string, unknown>>> = {},
): Record<string, unknown> {
  return schemaWithExtraArgs(
    name,
    'inputs',
    Object.fromEntries([
      ...[...READ_ONLY_IGNORED_ARG_KEYS].map(
        (key) => [key, { ...toolArgSchema(key), readOnly: true }] as const,
      ),
      ...Object.entries(extras),
    ]),
  );
}

// @lat: [[tool-catalog#Tool catalog#Markets and logistics]]
/**
 * Price keys the closed `order_input` schema admits but never reads: input
 * price is catalog/state derived. The handler echoes any supplied key in
 * `ignoredArgs` instead of silently discarding it (boundary policy,
 * `runner/tool-validation.ts`).
 */
const ORDER_INPUT_PRICE_ARG_KEYS = [
  'priceCents',
  'price_cents',
  'pricePerLb',
  'price_per_lb',
  'salePriceCents',
  'marketValueCents',
  'costCents',
  'grossCents',
] as const;

/**
 * One mix-component argument family. Purpose: the same table drives schema,
 * lot validation and the persisted composition so a provider cannot declare a
 * different ration than the handler mixes. Owner: the inputs tool domain.
 * Sync: `productIds` must stay catalog feed SKUs and the share band must bound
 * every mixed lot; `protein*` is kept as the legacy grain-lot alias.
 */
interface TmrComponentSpec {
  readonly label: string;
  readonly lotKeys: readonly string[];
  readonly qtyKeys: readonly string[];
  readonly productIds: readonly string[];
  readonly minSharePct: number;
  readonly maxSharePct: number;
}

const TMR_HAY_SPEC: TmrComponentSpec = {
  label: 'hay',
  lotKeys: ['hayLotId', 'hay_lot_id'],
  qtyKeys: ['hayKg', 'hay_kg'],
  productIds: ['hay'],
  minSharePct: 5,
  maxSharePct: 40,
};
const TMR_SILAGE_SPEC: TmrComponentSpec = {
  label: 'silage',
  lotKeys: ['silageLotId', 'silage_lot_id'],
  qtyKeys: ['silageKg', 'silage_kg'],
  productIds: ['silage'],
  minSharePct: 5,
  maxSharePct: 45,
};
const TMR_GRAIN_SPEC: TmrComponentSpec = {
  label: 'cattle-grain',
  lotKeys: ['grainLotId', 'grain_lot_id'],
  qtyKeys: ['grainKg', 'grain_kg'],
  productIds: ['cattle-grain'],
  minSharePct: 40,
  maxSharePct: 85,
};
const TMR_PROTEIN_ALIAS_SPEC: TmrComponentSpec = {
  ...TMR_GRAIN_SPEC,
  lotKeys: ['proteinLotId', 'protein_lot_id'],
  qtyKeys: ['proteinKg', 'protein_kg'],
};
const TMR_MINERAL_SPEC: TmrComponentSpec = {
  label: 'mineral-mix',
  lotKeys: ['mineralLotId', 'mineral_lot_id'],
  qtyKeys: ['mineralKg', 'mineral_kg'],
  productIds: ['mineral-mix'],
  minSharePct: 1,
  maxSharePct: 10,
};

/** Throughput behind the published 5 L/h draw on the mixer (provisional kg/h). */
const TMR_MIX_KG_PER_HOUR = 2_000;
/** Fallback tank size when a machine has no published on-board capacity. */
const TMR_DEFAULT_TANK_CAPACITY_L = 100;
/** Published maximum batch the mixer drum can hold (12 t). */
export const TMR_MAX_BATCH_KG = 12_000;

/**
 * Seed units that sow one acre at the crop's published seeding rate. Purpose:
 * a seed-applied biological is priced per acre, so the order needs the acre-equivalent
 * of the delivered seed units. Owner: the inputs tool domain; Sync: the crop
 * catalog seeding rate is the single rate authority.
 */
function seedUnitsPerAcreForCrop(
  crop: CropDefinition | undefined,
  productUnit: string,
): number | null {
  if (crop === undefined) return null;
  if (productUnit === 'acre') return 1;
  let units = 0;
  for (const rate of crop.planting.seed_rates) {
    const [rateUnit] = rate.unit.split('/');
    if (rateUnit === productUnit) units += rate.quantity;
  }
  if (units > 0) return units;
  if (productUnit === 'seeds') {
    const planted = seedPopulationForCrop(crop).plantedSeedsPerAcre;
    if (planted !== null && planted > 0) return planted;
  }
  return null;
}

/** First non-empty string among the accepted aliases of one mix argument. */
function tmrFirstLotId(
  input: Record<string, unknown>,
  keys: readonly string[],
): string {
  for (const key of keys) {
    const value = stringArgAny(input, key);
    if (value.length > 0) return value;
  }
  return '';
}

/** First positive safe-integer quantity among the accepted aliases. */
function tmrFirstKg(
  input: Record<string, unknown>,
  keys: readonly string[],
): number {
  for (const key of keys) {
    const value = numberArg(input, key, Number.NaN);
    if (Number.isSafeInteger(value) && value > 0) return value;
  }
  return 0;
}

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
        'Order a catalog-priced input for next-morning delivery. The result reports dueDay/dueYearIndex and etaTick; inventory arrives on the morning delivery tick, so do not plant before that day. Fill is scaled by supplier standing (inputAvailabilityFactor): a PARTIAL_FILL result reports requestedQuantity, fulfilledQuantity, fillPct and shortfallQuantity, so top up the shortfall with another order_input before planting.',
      inputSchema: inputActionSchema('order_input', {
        idempotencyKey: {
          type: 'string',
          description:
            'Optional replay key; a repeat call with the same key returns the original order without a second debit.',
        },
        idempotency_key: { type: 'string' },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const varietyAvailabilityFor = (requestedVariety: string) => {
          const seedStock =
            state.extendedSystems?.inputMarket?.stockByCategory?.seed ??
            state.extendedSystems?.inputMarket?.stock;
          return varietyOrderAvailability({
            varietyId: requestedVariety,
            orderDay: state.clock.day,
            yearIndex: state.clock.yearIndex,
            demandIndex: varietyOrderDemandIndex(
              requestedVariety,
              state.clock.yearIndex,
            ),
            ...(typeof seedStock === 'number' && Number.isFinite(seedStock)
              ? { availableUnits: seedStock }
              : {}),
          });
        };
        const productId = stringArgAny(
          input,
          'product',
          'item',
          'productId',
          'product_id',
        );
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
        let varietyOrderPremiumPct: number | undefined;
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
          const availability = varietyAvailabilityFor(varietyId);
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
          // The variety premium is applied to the order value, not to the
          // 1-cent-per-seed unit floor: a 6% premium on a 1-cent seed would
          // round back to 1 cent and vanish. Pass the percentage through so
          // placeInputOrder prices it on the gross.
          varietyOrderPremiumPct = premiumPct - availability.discountPct;
          orderedProduct = {
            ...product,
            id: seedProductIdForVariety(product.id, varietyId),
            name: `${product.name} (${varietyId})`,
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
        // Farm-saved seed integrity is state-derived: the caller cannot declare
        // dealer-grade purity or a trait licence. relicense_seed is the sole
        // writer that clears the stewardship audit.
        if (savedSeed) {
          const rejectedIntegrityArgs: string[] = [];
          for (const key of [
            'purity',
            'germinationPct',
            'germination_pct',
            'vigor',
          ]) {
            if (input[key] !== undefined) rejectedIntegrityArgs.push(key);
          }
          if (
            input['traitLicensed'] === true ||
            input['trait_licensed'] === true ||
            input['certified'] === true
          ) {
            rejectedIntegrityArgs.push(
              input['traitLicensed'] !== undefined
                ? 'traitLicensed'
                : input['trait_licensed'] !== undefined
                  ? 'trait_licensed'
                  : 'certified',
            );
          }
          if (rejectedIntegrityArgs.length > 0) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                productId,
                field: rejectedIntegrityArgs[0],
                reason:
                  'farm-saved seed purity and trait licence are state-derived; dealer-grade purity or a trait licence cannot be attested at order time',
                rejectedArgs: rejectedIntegrityArgs,
              },
            };
          }
        }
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
        let effectiveRefugeAcres = refugeAcres;
        let effectiveRefugeTotal = refugeTotal;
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
          // The gate answers from persisted refuge state; stamp those values
          // on the ordered seed lot so a caller cannot upgrade its own record.
          const gateData = refugeGate.data as Record<string, unknown>;
          if (typeof gateData['refugeAcres'] === 'number') {
            effectiveRefugeAcres = gateData['refugeAcres'];
          }
          if (typeof gateData['refugeTotalAcres'] === 'number') {
            effectiveRefugeTotal = gateData['refugeTotalAcres'];
          }
        }
        if (!savedSeed && orderedProduct.category === 'seed') {
          const claimedQualityArgs = [
            'germinationPct',
            'germination_pct',
            'vigor',
            'purity',
          ].filter((key) => input[key] !== undefined);
          if (claimedQualityArgs.length > 0) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                productId,
                field: claimedQualityArgs[0],
                reason:
                  'certified dealer seed quality is catalog-derived; callers cannot supply germinationPct, vigor or purity',
                rejectedArgs: claimedQualityArgs,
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
        // Seed-applied biological: bought with the seed at the published acre
        // price, carried on the seed lot, and recorded at planting with no
        // second charge. The acres come from the catalog seeding rate.
        const seedTreatmentRequested =
          input['seedTreatment'] === true || input['seed_treatment'] === true;
        let seedTreatmentCharge: SeedTreatmentCharge | undefined;
        if (seedTreatmentRequested) {
          if (product.category !== 'seed') {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                productId,
                reason: 'seedTreatment applies only to seed products',
              },
            };
          }
          const treatmentAcresRate = seedUnitsPerAcreForCrop(
            context?.catalog === undefined
              ? undefined
              : findCropDefinition(
                  context.catalog.crops,
                  product.id.replace(/^seed-/, ''),
                ),
            product.base_price.unit,
          );
          const treatmentCentsPerAcre = amendmentPriceCentsPerAcre(
            'seed_treatment',
            context?.catalog?.products,
          );
          if (
            treatmentAcresRate === null ||
            treatmentCentsPerAcre === undefined
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                productId,
                reason:
                  'seed treatment pricing needs the crop seeding rate and the seed_treatment catalog price',
              },
            };
          }
          seedTreatmentCharge = {
            centsPerAcre: treatmentCentsPerAcre,
            unitsPerAcre: treatmentAcresRate,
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
          getInputSupplierReputationScore(state, supplier.id),
        );
        // Floor-priced seed SKUs sit on the one-cent-per-seed integer floor
        // (e.g. soybean at 140,000 seeds/ac would cost 1,400x the per-acre
        // basis). Quote them on the published per-acre seed-cost basis the
        // catalog economics indicator uses, so the ledger debit and the
        // indicator are the same authority.
        const seedPriceBasis = (() => {
          if (
            product.category !== 'seed' ||
            product.base_price.unit !== 'seeds' ||
            product.base_price.amount_cents > 1
          ) {
            return undefined;
          }
          const catalog = context?.catalog;
          if (catalog === undefined) return undefined;
          const cropIdForSeed = product.id.replace(/^seed-/, '');
          const crop = catalog.crops.crops.find(
            (candidate) => candidate.id === cropIdForSeed,
          );
          if (crop === undefined) return undefined;
          const seedRate = crop.planting.seed_rates.find(
            (rate) => rate.unit.split('/')[0] === 'seeds',
          );
          const centsPerAcre = seedCostCentsPerAcre(crop, catalog.products);
          if (
            seedRate === undefined ||
            seedRate.quantity <= 0 ||
            centsPerAcre === null
          ) {
            return undefined;
          }
          return { centsPerAcre, seedsPerAcre: seedRate.quantity };
        })();
        const result = placeInputOrder(
          state,
          orderedProduct,
          supplier,
          quantity,
          {
            ...(seedPriceBasis === undefined ? {} : { seedPriceBasis }),
            ...(typeof deliveryDayValue === 'number'
              ? { deliveryDay: Math.trunc(deliveryDayValue) }
              : {}),
            ...(typeof input['supplierStockUnits'] === 'number'
              ? { supplierStockUnits: Math.trunc(input['supplierStockUnits']) }
              : typeof input['supplierStock'] === 'number'
                ? { supplierStockUnits: Math.trunc(input['supplierStock']) }
                : {}),
            ...(effectiveRefugeAcres === undefined
              ? {}
              : { refugeAcres: effectiveRefugeAcres }),
            ...(effectiveRefugeTotal === undefined
              ? {}
              : { refugeTotalAcres: effectiveRefugeTotal }),
            ...(typeof context?.seed === 'string'
              ? { seed: context.seed }
              : {}),
            ...(varietyOrderPremiumPct === undefined
              ? {}
              : { orderValuePremiumPct: varietyOrderPremiumPct }),
            ...(seedTreatmentCharge === undefined
              ? {}
              : { seedTreatment: true, seedTreatmentCharge }),
            ...(() => {
              const key = stringArgAny(
                input,
                'idempotencyKey',
                'idempotency_key',
              );
              return key.length === 0 ? {} : { idempotencyKey: key };
            })(),
            ...(hasSeedLotArgs ? seedLotArgs : {}),
          },
        );
        // Supplied price keys are never price authority: echo them so the
        // caller sees they were discarded rather than assumed.
        const ignoredPriceArgs = ORDER_INPUT_PRICE_ARG_KEYS.filter(
          (key) => input[key] !== undefined,
        );
        const ignoredPriceFields =
          ignoredPriceArgs.length === 0
            ? {}
            : {
                ignoredArgs: [...ignoredPriceArgs],
                priceAuthority: 'catalog-derived' as const,
              };
        if (result.code === 'INSUFFICIENT_FUNDS' && codRequired) {
          return {
            ...result,
            code: 'COD_REQUIRED',
            data: {
              ...asRecord(result.data),
              codRequired: true,
              ...ignoredPriceFields,
            },
          };
        }
        // ETA-revision notice: only a shock rationing a scheduled delivery
        // changes the ETA; a supplier-stock or standing shortfill does not.
        const orderData = asRecord(result.data);
        const rationingPct = orderData['rationingPct'];
        const requestedQuantity = orderData['requestedQuantity'];
        const fulfilledQuantity = orderData['fulfilledQuantity'];
        const shockRationed =
          typeof rationingPct === 'number' && rationingPct < 100;
        // PARTIAL_FILL tells the agent to top up; name the missing pounds and
        // the tool that reorders (F09).
        const partialFillFields =
          result.code === 'PARTIAL_FILL' &&
          typeof requestedQuantity === 'number' &&
          typeof fulfilledQuantity === 'number'
            ? {
                shortfallQuantity: Math.max(
                  0,
                  requestedQuantity - fulfilledQuantity,
                ),
                fillPct:
                  requestedQuantity <= 0
                    ? 0
                    : Math.max(
                        0,
                        Math.min(
                          100,
                          Math.round(
                            (fulfilledQuantity * 10000) / requestedQuantity,
                          ) / 100,
                        ),
                      ),
                enablingTool: 'order_input',
                recoveryHint:
                  'Supplier standing scaled the fill; order_input the shortfallQuantity before planting.',
              }
            : {};
        // A rationing shock prices substitutes from the catalog so the
        // recovered quantity names a real SKU and unit price instead of an
        // abstract 50% recovery.
        const substituteNames = Array.isArray(orderData['substitutes'])
          ? (orderData['substitutes'] as unknown[]).filter(
              (entry): entry is string => typeof entry === 'string',
            )
          : [];
        const firstSubstitute = substituteNames[0];
        const substituteProduct =
          firstSubstitute === undefined
            ? undefined
            : context?.catalog?.products.products.find(
                (candidate) => candidate.id === firstSubstitute,
              );
        const substituteFields =
          orderData['substituteUsed'] === true && firstSubstitute !== undefined
            ? {
                substituteSku: firstSubstitute,
                substituteCatalogPriced: substituteProduct !== undefined,
                ...(substituteProduct === undefined
                  ? {}
                  : {
                      substituteUnitPriceCents:
                        substituteProduct.base_price.amount_cents,
                      substituteUnit: substituteProduct.base_price.unit,
                    }),
              }
            : {};
        if (
          (result.code === 'OK' || result.code === 'PARTIAL_FILL') &&
          shockRationed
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
            data: {
              ...orderData,
              ...partialFillFields,
              ...substituteFields,
              ...ignoredPriceFields,
            },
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
        if (
          varietyId.length === 0 &&
          Object.keys(partialFillFields).length === 0 &&
          Object.keys(substituteFields).length === 0 &&
          ignoredPriceArgs.length === 0
        ) {
          return result;
        }
        return {
          ...result,
          data: {
            ...orderData,
            ...partialFillFields,
            ...substituteFields,
            ...ignoredPriceFields,
            ...(varietyId.length === 0
              ? {}
              : {
                  varietyId,
                  productId: orderedProduct.id,
                  varietyAvailability: varietyAvailabilityFor(varietyId),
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
      inputSchema: inputActionSchema('cancel_input_order'),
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
        'Clear the licence breach on farm-saved trait seed so it can be planted. Charges the published stewardship fine; call this tool with the inventory seedLotId.',
      inputSchema: inputActionSchema('relicense_seed', {
        seedLotId: { type: 'string' },
        seed_lot_id: { type: 'string' },
      }),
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
        // Only a lot carrying a trait-licence requirement can be relicensed;
        // non-trait saved seed has no breach to clear and no fine to post.
        if (lot.seedLot.traitLicensed === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              seedLotId,
              productId: lot.productId,
              reason:
                'seed lot carries no trait-licence requirement; nothing to relicense',
              enablingTool: 'plant_field',
            },
          };
        }
        const receiptKey = `seed_receipt:${seedLotId}`;
        const seedKey = lot.seedLot?.lotKey ?? seedLotId;
        const fineOnceKey = `saved-trait-seed-fine:${seedKey}`;
        const fineCents = stewardshipAudit(true).fineCents;
        const alreadyLicensed = lot.seedLot?.traitLicensed === true;
        if (alreadyLicensed) {
          const inventory = [...state.inventory];
          inventory[index] = {
            ...lot,
            specialtyIdentity: {
              ...(lot.specialtyIdentity ?? {}),
              stewardshipAuditPassed: true,
              licensingReceipt:
                lot.specialtyIdentity?.licensingReceipt ?? receiptKey,
            } as NonNullable<typeof lot.specialtyIdentity>,
          };
          return {
            state: { ...state, inventory },
            code: 'OK',
            data: {
              seedLotId,
              traitLicensed: true,
              fineCents: 0,
              alreadyLicensed: true,
            },
          };
        }
        const fineAlreadyPosted = hasLedgerOnceKey(state.ledger, fineOnceKey);
        if (!fineAlreadyPosted && fineCents > state.finance.cashCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              seedLotId,
              requiredCents: fineCents,
            },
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
          fineOnceKey,
        );
        const inventory = [...state.inventory];
        inventory[index] = {
          ...lot,
          seedLot: relicenseSeedLot(lot.seedLot),
          specialtyIdentity: {
            ...(lot.specialtyIdentity ?? {}),
            licensingReceipt: receiptKey,
            stewardshipAuditPassed: true,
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
          data: {
            seedLotId,
            traitLicensed: true,
            fineCents: fineAlreadyPosted ? 0 : fineCents,
            ...(fineAlreadyPosted ? { fineAlreadyPosted: true } : {}),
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
        'Mix a complete TMR from hay, silage, cattle-grain (or the protein alias) and mineral-mix lots with a delivered, serviceable tmr_mixer wagon. All four categories are required and the grain share must be 40-85% of the mix by weight; a batch above the published 12,000 kg drum cap is refused. Pad temperature/wetness and frozen/soaked feed conditions derive from the run weather/soil and lot condition when omitted (pass trafficOverride:true to force). The handler scales mixing time by the wagon work-rate factor, rolls breakdown and cold-start risk (seeded), charges crew hours (operatorId, default W-owner), posts state-derived fuel and wear, and persists the composition/setting on the tmr-ration lot; the 7-day dairy top-dress is stamped only when that lot is actually fed (manage_livestock action=feed or the automatic feeder).',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: { type: 'string' },
          machineId: { type: 'string' },
          machine_id: { type: 'string' },
          operatorId: { type: 'string' },
          operator_id: { type: 'string' },
          workerId: { type: 'string' },
          worker_id: { type: 'string' },
          herdId: { type: 'string' },
          herd_id: { type: 'string' },
          hayLotId: { type: 'string' },
          hay_lot_id: { type: 'string' },
          hayKg: { type: 'integer' },
          hay_kg: { type: 'integer' },
          silageLotId: { type: 'string' },
          silage_lot_id: { type: 'string' },
          silageKg: { type: 'integer' },
          silage_kg: { type: 'integer' },
          grainLotId: { type: 'string' },
          grain_lot_id: { type: 'string' },
          grainKg: { type: 'integer' },
          grain_kg: { type: 'integer' },
          proteinLotId: { type: 'string' },
          protein_lot_id: { type: 'string' },
          proteinKg: { type: 'integer' },
          protein_kg: { type: 'integer' },
          mineralLotId: { type: 'string' },
          mineral_lot_id: { type: 'string' },
          mineralKg: { type: 'integer' },
          mineral_kg: { type: 'integer' },
          padWaterFraction: { type: 'number' },
          pad_water_fraction: { type: 'number' },
          padTemperatureC: { type: 'number' },
          pad_temperature_c: { type: 'number' },
          trafficOverride: { type: 'boolean' },
          traffic_override: { type: 'boolean' },
          silageFrozen: { type: 'boolean' },
          silage_frozen: { type: 'boolean' },
          haySoaked: { type: 'boolean' },
          hay_soaked: { type: 'boolean' },
        },
      },
      available: (state) => state.livestock.length > 0,
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const products = context?.catalog?.products.products ?? [];
        const equipment = context?.catalog?.equipment.machines ?? [];
        const grainSpec =
          tmrFirstLotId(input, TMR_GRAIN_SPEC.lotKeys).length > 0 ||
          tmrFirstKg(input, TMR_GRAIN_SPEC.qtyKeys) > 0
            ? TMR_GRAIN_SPEC
            : TMR_PROTEIN_ALIAS_SPEC;
        const specs = [
          TMR_HAY_SPEC,
          TMR_SILAGE_SPEC,
          grainSpec,
          TMR_MINERAL_SPEC,
        ];
        const components: {
          spec: TmrComponentSpec;
          lotId: string;
          quantityKg: number;
          productId: string;
        }[] = [];
        const missing: string[] = [];
        for (const spec of specs) {
          const lotId = tmrFirstLotId(input, spec.lotKeys);
          const quantityKg = tmrFirstKg(input, spec.qtyKeys);
          if (lotId.length === 0 || quantityKg <= 0) {
            missing.push(spec.label);
            continue;
          }
          components.push({ spec, lotId, quantityKg, productId: '' });
        }
        if (missing.length > 0) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: {
              reason: 'TMR needs hay, silage, grain and mineral-mix lots',
              missing,
              requiredKg: specs
                .filter((spec) => missing.includes(spec.label))
                .reduce(
                  (total, spec) => total + tmrFirstKg(input, spec.qtyKeys),
                  0,
                ),
              availableKg: 0,
              enablingTool: 'order_input',
            },
          };
        }
        let totalKg = 0;
        let grainKg = 0;
        let totalValueCents = 0;
        let worstAssay: 'safe' | 'suspect' | 'contaminated' | undefined;
        const componentKg: Record<string, number> = {};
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
            component.quantityKg > lot.quantity + 1e-9 ||
            !component.spec.productIds.includes(lot.productId)
          ) {
            return {
              state,
              code: 'INSUFFICIENT_INVENTORY',
              data: {
                lotId: component.lotId,
                component: component.spec.label,
                requiredKg: component.quantityKg,
                availableKg: lot?.quantity ?? 0,
                enablingTool: 'order_input',
              },
            };
          }
          if (isLotQuarantined(lot)) {
            return {
              state,
              code: 'FEED_HOLD',
              data: {
                lotId: lot.id,
                component: component.spec.label,
                reason: 'TMR component lot is under feed-safety quarantine',
                enablingTool: 'manage_livestock',
                action: 'manage_feed_safety',
              },
            };
          }
          const assay = feedSafetyAssay(lot);
          if (assay === 'contaminated') {
            return {
              state,
              code: 'UNSOUND_LOT',
              data: {
                lotId: lot.id,
                component: component.spec.label,
                assay,
                reason: 'contaminated feed cannot be blended into a TMR',
                enablingTool: 'manage_livestock',
                action: 'manage_feed_safety',
              },
            };
          }
          if (assay === 'suspect') worstAssay = 'suspect';
          component.productId = lot.productId;
          totalKg += component.quantityKg;
          componentKg[lot.productId] =
            (componentKg[lot.productId] ?? 0) + component.quantityKg;
          if (
            component.spec === TMR_GRAIN_SPEC ||
            component.spec === TMR_PROTEIN_ALIAS_SPEC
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
        const grainShare = totalKg > 0 ? grainKg / totalKg : 0;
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
        for (const component of components) {
          const sharePct = (component.quantityKg / totalKg) * 100;
          if (
            sharePct < component.spec.minSharePct ||
            sharePct > component.spec.maxSharePct
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                component: component.spec.label,
                sharePct,
                reason: `${component.spec.label} share out of bounds`,
              },
            };
          }
        }
        if (totalKg > TMR_MAX_BATCH_KG) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              totalKg,
              maxBatchKg: TMR_MAX_BATCH_KG,
              reason: `batch exceeds the mixer drum capacity (${TMR_MAX_BATCH_KG} kg)`,
            },
          };
        }
        const clock = state.clock;
        const leaseExpired = (
          machine: (typeof state.machinery.machines)[number],
        ) =>
          machine.leased === true &&
          machine.leaseExpiryYearIndex !== undefined &&
          machine.leaseExpiryDay !== undefined &&
          (machine.leaseExpiryYearIndex < clock.yearIndex ||
            (machine.leaseExpiryYearIndex === clock.yearIndex &&
              machine.leaseExpiryDay <= clock.day));
        const requestedMachineId = stringArgAny(
          input,
          'machineId',
          'machine_id',
        );
        const selected =
          requestedMachineId.length > 0
            ? state.machinery.machines.find(
                (machine) => machine.machineId === requestedMachineId,
              )
            : state.machinery.machines.find(
                (machine) =>
                  machine.equipmentId === 'tmr_mixer' &&
                  machineDelivered(machine, clock.yearIndex, clock.day) &&
                  !machineGrounded(machine) &&
                  machine.outOfService !== true &&
                  machine.condition > 0 &&
                  !machineLayUpActive(machine, clock.yearIndex) &&
                  !machineServiceOverdue(machine) &&
                  !leaseExpired(machine),
              );
        if (selected === undefined) {
          // Name the recovery tool the state actually calls for: a wagon that
          // is present but grounded/broken needs repair, not a second purchase.
          const ownedWagon = state.machinery.machines.find(
            (machine) => machine.equipmentId === 'tmr_mixer',
          );
          const repairable =
            ownedWagon !== undefined &&
            (machineGrounded(ownedWagon) ||
              ownedWagon.outOfService === true ||
              ownedWagon.condition <= 0);
          const serviceDue =
            ownedWagon !== undefined && machineServiceOverdue(ownedWagon);
          const laidUp =
            ownedWagon !== undefined &&
            machineLayUpActive(ownedWagon, clock.yearIndex);
          return {
            state,
            code: 'NO_CAPABLE_EQUIPMENT',
            data: {
              operation: 'construct',
              reason: 'a delivered, serviceable tmr_mixer wagon is required',
              enablingTool: laidUp
                ? 'unlay_machine'
                : repairable
                  ? 'repair_machine'
                  : serviceDue
                    ? 'schedule_maintenance'
                    : 'buy_machine',
              ...(laidUp
                ? { alternativeTool: 'draw_machine_from_layup' }
                : {}),
            },
          };
        }
        if (selected.equipmentId !== 'tmr_mixer') {
          return {
            state,
            code: 'NO_CAPABLE_EQUIPMENT',
            data: {
              machineId: selected.machineId,
              reason: 'bound machine is not a tmr_mixer',
              enablingTool: 'buy_machine',
            },
          };
        }
        if (!machineDelivered(selected, clock.yearIndex, clock.day)) {
          return {
            state,
            code: 'MACHINE_NOT_DELIVERED',
            data: {
              machineId: selected.machineId,
              availableDay: selected.availableDay ?? null,
              enablingTool: 'get_machinery_status',
            },
          };
        }
        if (
          machineGrounded(selected) ||
          selected.outOfService === true ||
          selected.condition <= 0
        ) {
          return {
            state,
            code: 'NO_CAPABLE_EQUIPMENT',
            data: {
              machineId: selected.machineId,
              reason: 'wagon is grounded or broken',
              enablingTool: 'repair_machine',
            },
          };
        }
        if (machineLayUpActive(selected, clock.yearIndex)) {
          return {
            state,
            code: 'NO_CAPABLE_EQUIPMENT',
            data: {
              machineId: selected.machineId,
              reason: 'wagon is laid up for this year',
              enablingTool: 'unlay_machine',
              alternativeTool: 'draw_machine_from_layup',
            },
          };
        }
        if (machineServiceOverdue(selected)) {
          return {
            state,
            code: 'NO_CAPABLE_EQUIPMENT',
            data: {
              machineId: selected.machineId,
              reason: 'wagon service is overdue',
              enablingTool: 'schedule_maintenance',
            },
          };
        }
        if (leaseExpired(selected)) {
          return {
            state,
            code: 'NO_CAPABLE_EQUIPMENT',
            data: {
              machineId: selected.machineId,
              reason: 'wagon lease has expired',
              enablingTool: 'buy_machine',
            },
          };
        }
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const freezingVerdict = freezingForState(state, seed);
        let weatherToday: ReturnType<typeof weatherForRunDay> | undefined;
        try {
          weatherToday = weatherForRunDay({
            seed,
            climate: state.climate,
            yearIndex: clock.yearIndex,
            day: clock.day,
          });
        } catch {
          weatherToday = undefined;
        }
        const padWaterRaw = numberArg(
          input,
          'padWaterFraction',
          numberArg(input, 'pad_water_fraction', Number.NaN),
        );
        const padTempRaw = numberArg(
          input,
          'padTemperatureC',
          numberArg(input, 'pad_temperature_c', Number.NaN),
        );
        // Pad wetness falls back to the run's soil seam (mean field water
        // fraction) so an omitted argument cannot silently skip the pad gate.
        let soilWaterFraction: number | undefined;
        {
          const fractions = state.fields
            .map((field) => {
              const soil = field.soil;
              if (
                soil === undefined ||
                !Number.isFinite(soil.waterMm) ||
                !Number.isFinite(soil.fieldCapacityMm) ||
                soil.fieldCapacityMm <= 0
              ) {
                return undefined;
              }
              return Math.max(
                0,
                Math.min(1, soil.waterMm / soil.fieldCapacityMm),
              );
            })
            .filter((value): value is number => value !== undefined);
          if (fractions.length > 0) {
            soilWaterFraction =
              fractions.reduce((total, value) => total + value, 0) /
              fractions.length;
          }
        }
        const weatherTemperature =
          freezingVerdict.temperatureC !== undefined
            ? freezingVerdict.temperatureC
            : weatherToday === undefined
              ? undefined
              : (weatherToday.tMinC + weatherToday.tMaxC) / 2;
        const waterFraction = Number.isFinite(padWaterRaw)
          ? Math.min(1, Math.max(0, padWaterRaw))
          : soilWaterFraction;
        const temperatureC = Number.isFinite(padTempRaw)
          ? padTempRaw
          : weatherTemperature;
        const trafficOverride =
          input['trafficOverride'] === true ||
          input['traffic_override'] === true;
        const weather: MachineWeatherContext = {
          ...(waterFraction !== undefined ? { waterFraction } : {}),
          ...(temperatureC !== undefined ? { temperatureC } : {}),
          ...(trafficOverride ? { trafficOverride: true } : {}),
        };
        // Feed condition: explicit caller flags override; otherwise an exposed
        // stored lot on a freezing/wet day derives the frozen/soaked state.
        const silageLot = state.inventory.find(
          (lot) => lot.id === tmrFirstLotId(input, TMR_SILAGE_SPEC.lotKeys),
        );
        const hayLot = state.inventory.find(
          (lot) => lot.id === tmrFirstLotId(input, TMR_HAY_SPEC.lotKeys),
        );
        const silageFrozenArg =
          typeof input['silageFrozen'] === 'boolean'
            ? input['silageFrozen']
            : typeof input['silage_frozen'] === 'boolean'
              ? input['silage_frozen']
              : undefined;
        const haySoakedArg =
          typeof input['haySoaked'] === 'boolean'
            ? input['haySoaked']
            : typeof input['hay_soaked'] === 'boolean'
              ? input['hay_soaked']
              : undefined;
        const freezing = freezingVerdict.freezing;
        const wetDay = (weatherToday?.precipMm ?? 0) >= 2;
        const frozenSilage =
          silageFrozenArg ??
          (freezing &&
            silageLot !== undefined &&
            silageLot.storageStructureId === undefined);
        const soakedHay =
          haySoakedArg ??
          (wetDay &&
            hayLot !== undefined &&
            hayLot.storageStructureId === undefined);
        const padFrozen =
          temperatureC !== undefined && temperatureC < 2
            ? true
            : freezing;
        const padMuddy = waterFraction !== undefined && waterFraction >= 0.85;
        const conditionData = {
          waterFraction: waterFraction ?? null,
          temperatureC: temperatureC ?? null,
          trafficOverride,
          frozenSilage,
          soakedHay,
        };
        if (frozenSilage && !trafficOverride) {
          return {
            state,
            code: 'FEED_FROZEN',
            data: { ...conditionData, enablingTool: 'mix_tmr' },
          };
        }
        if (soakedHay && !trafficOverride) {
          return {
            state,
            code: 'FEED_SOAKED',
            data: { ...conditionData, enablingTool: 'mix_tmr' },
          };
        }
        if ((padFrozen || padMuddy) && !trafficOverride) {
          return {
            state,
            code: 'PAD_UNTRAFFICABLE',
            data: { ...conditionData, enablingTool: 'mix_tmr' },
          };
        }
        // A poorly conditioned wagon mixes slower: the work-rate factor is the
        // same one the scheduler applies to field work.
        const rateFactor = machineWorkRateFactor(selected.condition);
        const mixingHours = Math.max(
          0.25,
          Math.round(
            (totalKg / TMR_MIX_KG_PER_HOUR / rateFactor) * 100,
          ) / 100,
        );
        // Cold-start failure is a real seeded roll, not advisory only: a
        // summer-diesel wagon on a freezing day can fail to start and stays
        // blocked until winter grade is added (or the day turns).
        const coldRisk = coldStartFailureRisk(
          selected.winterDiesel === true,
          freezing,
        );
        if (coldRisk > 0 && selected.fuelTankL !== undefined) {
          const coldRoll = uniform(
            seed,
            'machinery',
            clock.day,
            rngPhaseCoordinate(
              clock.yearIndex,
              clock.phase,
              'tmr-coldstart',
              selected.machineId,
            ),
            0,
          );
          if (coldRoll < coldRisk) {
            return {
              state,
              code: 'COLD_START_REFUSED',
              data: {
                machineId: selected.machineId,
                coldStartRiskPct: Math.round(coldRisk * 100),
                temperatureC: temperatureC ?? null,
                reason:
                  'wagon will not start on summer-grade diesel in a freeze',
                enablingTool: 'refuel',
                operationalHint:
                  'pass refuel { grade: "winter", drainFirst: true } to switch a full summer tank',
              },
            };
          }
        }
        // Crew gate: mixing consumes operator hours through the labour path; an
        // exhausted/absent hand is refused before any lot or ledger mutation.
        const ordinal = dayOrdinal(clock.yearIndex, clock.day);
        const requestedOperator = stringArgAny(
          input,
          'operatorId',
          'operator_id',
          'workerId',
          'worker_id',
        );
        const operatorId =
          requestedOperator.length === 0 ? 'W-owner' : requestedOperator;
        let crewState = state;
        let labourPayCents = 0;
        let ownerHoursCharged = 0;
        if (operatorId === 'W-owner') {
          ownerHoursCharged = mixingHours;
          const worked =
            state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
          const ceiling = ownerDailyHourCeiling();
          if (worked + ownerHoursCharged > ceiling) {
            return {
              state,
              code: 'NO_OPERATOR',
              data: {
                operatorId,
                projectedHours: worked + ownerHoursCharged,
                maxHoursPerDay: ceiling,
                reason: 'the owner has no hours left today to mix TMR',
                enablingTool: 'hire_worker',
                alternativeTool: 'rest_worker',
              },
            };
          }
        } else {
          const found = state.labour?.workers.find(
            (candidate) => candidate.id === operatorId,
          );
          if (found === undefined) {
            return {
              state,
              code: 'NO_OPERATOR',
              data: {
                operatorId,
                enablingTool: 'manage_workforce',
                alternativeTool: 'hire_worker',
              },
            };
          }
          if (
            !found.employed ||
            found.injury !== undefined ||
            found.illness !== undefined ||
            found.fatigue >= 90
          ) {
            return {
              state,
              code: 'NO_OPERATOR',
              data: {
                operatorId,
                reason: 'operator is unavailable for mixing',
                enablingTool: 'hire_worker',
                alternativeTool: 'rest_worker',
              },
            };
          }
          const updated = updateWorkerDay(found, {
            hoursWorked: mixingHours,
            overtimeAllowed: true,
            overtimeMultiplier: 1.5,
          });
          labourPayCents = updated.payAccruedCents - found.payAccruedCents;
          crewState = {
            ...state,
            ...(state.labour === undefined
              ? {}
              : {
                  labour: {
                    ...state.labour,
                    workers: state.labour.workers.map((candidate) =>
                      candidate.id === found.id ? updated : candidate,
                    ),
                  },
                }),
          };
          crewState = recordOperatorHoursWorked(
            crewState,
            operatorId,
            mixingHours,
            ordinal,
          );
        }
        if (
          operatorId === 'W-owner' &&
          ownerHoursCharged > 0 &&
          state.extendedSystems?.wellbeing !== undefined
        ) {
          crewState = {
            ...crewState,
            extendedSystems: {
              ...state.extendedSystems,
              wellbeing: {
                ...state.extendedSystems.wellbeing,
                workedHoursToday: Math.min(
                  24,
                  (state.extendedSystems.wellbeing.workedHoursToday ?? 0) +
                    ownerHoursCharged,
                ),
              },
            },
          };
        }
        const mixerOverdue = calibrationOverdue(
          'tmr_mixer',
          selected.calibrationDays?.['tmr_mixer'],
          ordinal,
        );
        const calibrationDebitPct = tmrCalibrationDebitPct(mixerOverdue);
        const fuelRateLPerHour =
          equipment.find((row) => row.id === 'tmr_mixer')?.fuel_l_per_hour ?? 5;
        const burnL = machineFuelBurnL(
          mixingHours,
          fuelRateLPerHour,
          0,
          terrainFuelUplift(weather),
        );
        const dieselProduct = products.find((row) => row.id === 'diesel');
        const centsPerL = dieselQuoteCentsPerL({
          ...(dieselProduct === undefined
            ? {}
            : { catalogProduct: dieselProduct }),
          ...(state.supplyShocks === undefined
            ? {}
            : { supplyShocks: state.supplyShocks }),
          market: state.market,
          yearIndex: clock.yearIndex,
          day: clock.day,
        });
        const tankBeforeL = selected.fuelTankL ?? TMR_DEFAULT_TANK_CAPACITY_L;
        const fuelDraw = fuelBurnAgainstReserve(tankBeforeL, burnL);
        if (fuelDraw.dry) {
          return {
            state,
            code: 'FUEL_RESERVE_LOW',
            data: {
              machineId: selected.machineId,
              requiredL: burnL,
              fuelTankL: tankBeforeL,
              reserveL: FUEL_TANK_RESERVE_L,
              enablingTool: 'refuel',
            },
          };
        }
        const wearFactor = freezing ? COLD_WEAR_MULTIPLIER : 0.5;
        const worn = applyMachineWear(selected, {
          hours: mixingHours,
          wearFactor,
          weather,
        });
        const wearPoints =
          Math.round((selected.condition - worn.condition) * 10_000) / 10_000;
        // A TMR mixer has no catalog tank (`fuel_capacity_l: null`), so its
        // burn is a tankless cash purchase: debit `fuel`, credit `cash`. The
        // old inventory credit moved no diesel lot and left the asset account
        // out of step with the lot ledger.
        const fuelCents =
          fuelDraw.appliedBurnL > 0
            ? Math.max(
                1,
                Math.round(
                  fuelDraw.appliedBurnL * fuelBurnPriceCentsPerL(centsPerL),
                ),
              )
            : 0;
        const wearCents = Math.max(0, Math.round(wearPoints * 100));
        const cashCreditCents = fuelCents + wearCents;
        const entries = [
          ...(fuelCents > 0
            ? [
                {
                  accountId: 'fuel',
                  direction: 'debit' as const,
                  amountCents: fuelCents,
                },
              ]
            : []),
          ...(wearCents > 0
            ? [
                {
                  accountId: 'repairs',
                  direction: 'debit' as const,
                  amountCents: wearCents,
                },
              ]
            : []),
          ...(cashCreditCents > 0
            ? [
                {
                  accountId: 'cash',
                  direction: 'credit' as const,
                  amountCents: cashCreditCents,
                },
              ]
            : []),
        ];
        const ledger = postLedgerEntry(
          state.ledger,
          clock,
          `TMR mix: ${selected.machineId}`,
          entries,
        );
        let notices = fuelDraw.lowReserve
          ? [
              ...state.notices,
              {
                id: uniqueNoticeId(
                  `NOTICE-FUEL-${selected.machineId}-${clock.ticks}`,
                  state.notices,
                ),
                day: clock.day,
                yearIndex: clock.yearIndex,
                phase: clock.phase,
                code: FUEL_RESERVE_LOW_ALERT_CODE,
                message:
                  'TMR mixer fuel at the 5 L reserve; refuel before mixing',
              },
            ]
          : state.notices;
        if (mixerOverdue) {
          notices = [
            ...notices,
            {
              id: uniqueNoticeId(
                `NOTICE-CALIBRATION-${selected.machineId}-${clock.ticks}`,
                notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'CALIBRATION_STATUS',
              message: 'TMR mixer calibration overdue; ration output debited',
            },
          ];
        }
        // Mixing is real work: the same breakdown hazard the Night pass uses
        // rolls on the mix coordinate, and a break sets the repair downtime.
        const breakdownProbability = breakdownHazard(worn, mixingHours);
        const brokeDown = rollBreakdown(
          seed,
          clock.day,
          clock.phase,
          selected.machineId,
          breakdownProbability,
          clock.yearIndex,
        );
        const breakdownQuote = brokeDown
          ? machineRepairQuote({
              machine: worn,
              conditionGain: BREAKDOWN_REPAIR_CONDITION_GAIN,
              express: false,
              partsInStock: false,
              peakSeason: isPeakRepairSeason(clock.day),
              vendor: 'dealer',
              breakdown: true,
            })
          : undefined;
        const breakdownReadyTick =
          breakdownQuote === undefined
            ? undefined
            : readyTickAfterDays(clock.ticks, breakdownQuote.days);
        const machines = state.machinery.machines.map((machine) =>
          machine.machineId === selected.machineId
            ? {
                ...worn,
                fuelTankL: fuelDraw.tankAfterL,
                fuelCapacityL:
                  machine.fuelCapacityL ??
                  selected.fuelCapacityL ??
                  tankBeforeL,
                ...(breakdownQuote === undefined
                  ? {}
                  : {
                      outOfService: true,
                      readyTick: breakdownReadyTick,
                      repairTimeDays: breakdownQuote.days,
                      repairVendor: breakdownQuote.vendor,
                      partsStatus: 'ordered',
                      workshopJobId: `WS-${selected.machineId}-${clock.ticks}`,
                      breakdownRepairCents: breakdownQuote.totalCents,
                    }),
              }
            : machine,
        );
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
        const lotId = `TMR-${clock.yearIndex}-${clock.day}-${ledger.postings.length + 1}`;
        const rationLot = {
          id: lotId,
          productId: 'tmr-ration',
          quantity: Math.round(totalKg),
          unit: 'kg',
          valueCents: totalValueCents,
          components: components.map((component) => component.productId),
          grainSharePct: Math.round(grainShare * 1_000) / 10,
          ...(worstAssay === undefined ? {} : { hazardAssay: worstAssay }),
          tmrMix: {
            mixedByMachineId: selected.machineId,
            componentKg,
            grainSharePct: Math.round(grainShare * 1_000) / 10,
            calibrationDebitPct,
            mixingHours,
            fuelBurnL: fuelDraw.appliedBurnL,
            wearPoints,
            ...(frozenSilage ? { frozenSilage: true } : {}),
            ...(soakedHay ? { soakedHay: true } : {}),
            ...(waterFraction !== undefined || temperatureC !== undefined
              ? {
                  pad: {
                    ...(waterFraction !== undefined ? { waterFraction } : {}),
                    ...(temperatureC !== undefined ? { temperatureC } : {}),
                    ...(trafficOverride ? { trafficOverride: true } : {}),
                  },
                }
              : {}),
          },
        };
        // Mixing does not feed: the 7-day top-dress is stamped only when a
        // `tmr-ration` lot is actually fed (`manage_livestock action=feed` or
        // the automatic feeder), never at mix time.
        return {
          state: {
            ...crewState,
            inventory: [...inventory, rationLot],
            machinery: { ...state.machinery, machines },
            notices,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          },
          code: 'OK',
          data: {
            lotId,
            productId: 'tmr-ration',
            quantityKg: rationLot.quantity,
            grainShare,
            valueCents: totalValueCents,
            machineId: selected.machineId,
            mixingHours,
            rateFactor,
            fuelBurnL: fuelDraw.appliedBurnL,
            wearPoints,
            calibrationDebitPct,
            calibrationNotice: mixerOverdue,
            condition: conditionData,
            operator: {
              operatorId,
              hours: mixingHours,
              payCents: labourPayCents,
              ownerHoursCharged,
            },
            ...(breakdownQuote === undefined
              ? {}
              : {
                  brokeDown: true,
                  readyTick: breakdownReadyTick,
                  repairCents: breakdownQuote.totalCents,
                }),
          },
        };
      },
    },
  },
];

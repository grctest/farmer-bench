/** Defines agent tools for grain storage, drying, and inventory handling. */
import {
  dryGrainLot,
  estimateDrying,
  safeStorageMoisture,
} from '../../engine/drying.ts';
import { post } from '../../engine/ledger.ts';
import { marketCrop } from '../../engine/markets.ts';
import {
  BIN_PREP_COST_CENTS,
  BIN_PREP_EMPTY_FRACTION,
  BIN_PREP_OWNER_HOURS,
  binMixingDecision,
  storageCapacityAvailable,
  storedQuantityByUnit,
  storedQuantityInStructure,
} from '../../engine/storage-logistics.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

export const storageToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 25,
    tool: {
      name: 'manage_storage',
      domain: 'storage',
      action: 'manage',
      phase: 'M/A/E',
      description:
        'Estimate grain drying and storage; report crop profiles or refuse unsupported grain calculations.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const action = stringArg(input, 'action') || 'estimate';
        if (action === 'prep_bin') {
          const structureId = stringArg(input, 'structureId');
          const structure = state.structures.find(
            (candidate) => candidate.id === structureId,
          );
          if (structure === undefined) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                structureId,
                reason: 'storage structure must exist',
              },
            };
          }
          if (structure.capacityUnit !== 'bu') {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                structureId,
                reason: 'bin prep applies to bushel-capacity bins only',
              },
            };
          }
          if (!Number.isFinite(structure.capacity) || structure.capacity < 0) {
            throw new RangeError('storage structure capacity is invalid');
          }
          const occupiedBu = storedQuantityInStructure(
            state.inventory,
            structureId,
          );
          const emptyThresholdBu = Math.max(
            1,
            structure.capacity * BIN_PREP_EMPTY_FRACTION,
          );
          if (occupiedBu > emptyThresholdBu) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                structureId,
                occupiedBu,
                emptyThresholdBu,
                reason: 'bin must be empty-ish for prep (sweep/bait/aeration)',
              },
            };
          }
          if (input.baited !== undefined && typeof input.baited !== 'boolean') {
            throw new RangeError('baited must be a boolean');
          }
          const baited =
            typeof input.baited === 'boolean' ? input.baited : true;
          if (state.finance.cashCents < BIN_PREP_COST_CENTS) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: {
                requiredCents: BIN_PREP_COST_CENTS,
                availableCents: state.finance.cashCents,
              },
            };
          }
          const wellbeing = state.extendedSystems?.wellbeing;
          const workedHoursToday = wellbeing?.workedHoursToday ?? 0;
          if (
            wellbeing !== undefined &&
            workedHoursToday + BIN_PREP_OWNER_HOURS > 16
          ) {
            return {
              state,
              code: 'NO_OPERATOR',
              data: {
                workedHoursToday,
                requestedHours: BIN_PREP_OWNER_HOURS,
                limitHours: 16,
              },
            };
          }
          const ledger = post(
            state.ledger,
            state.clock,
            `Bin prep ${structureId}`,
            [
              {
                accountId: 'storage',
                direction: 'debit',
                amountCents: BIN_PREP_COST_CENTS,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: BIN_PREP_COST_CENTS,
              },
            ],
          );
          return {
            state: {
              ...state,
              structures: state.structures.map((candidate) =>
                candidate.id === structureId
                  ? {
                      ...candidate,
                      lastBinPrepYearIndex: state.clock.yearIndex,
                      lastBinPrepDay: state.clock.day,
                      binBaited: baited,
                    }
                  : candidate,
              ),
              finance: {
                ...state.finance,
                cashCents: state.finance.cashCents - BIN_PREP_COST_CENTS,
              },
              ledger,
              ...(wellbeing === undefined
                ? {}
                : {
                    extendedSystems: {
                      ...state.extendedSystems,
                      wellbeing: {
                        ...wellbeing,
                        workedHoursToday:
                          workedHoursToday + BIN_PREP_OWNER_HOURS,
                      },
                    },
                  }),
            },
            code: 'OK',
            data: {
              action,
              structureId,
              baited,
              costCents: BIN_PREP_COST_CENTS,
              ownerHours: BIN_PREP_OWNER_HOURS,
              preppedYearIndex: state.clock.yearIndex,
              preppedDay: state.clock.day,
            },
          };
        }
        if (action === 'dry_batch' || action === 'dry') {
          const lotId = stringArg(input, 'lotId');
          const lot = state.inventory.find(
            (candidate) => candidate.id === lotId,
          );
          if (lot === undefined) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { lotId, reason: 'inventory lot must exist' },
            };
          }
          const targetMoisturePct = numberArg(input, 'targetMoisturePct', 15);
          const rateCentsPerBu = numberArg(input, 'rateCentsPerBu', 8);
          const dried = dryGrainLot(lot, targetMoisturePct, rateCentsPerBu);
          if (
            dried.costCents > 0 &&
            state.finance.cashCents < dried.costCents
          ) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: {
                requiredCents: dried.costCents,
                availableCents: state.finance.cashCents,
              },
            };
          }
          const ledger =
            dried.costCents > 0
              ? post(state.ledger, state.clock, `Dry grain lot ${lotId}`, [
                  {
                    accountId: 'storage',
                    direction: 'debit',
                    amountCents: dried.costCents,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: dried.costCents,
                  },
                ])
              : state.ledger;
          return {
            state: {
              ...state,
              inventory: state.inventory.map((candidate) =>
                candidate.id === lotId ? dried.lot : candidate,
              ),
              finance: {
                ...state.finance,
                cashCents: state.finance.cashCents - dried.costCents,
              },
              ledger,
            },
            code: 'OK',
            data: {
              action,
              lotId,
              costCents: dried.costCents,
              ...dried.estimate,
            },
          };
        }
        const bushels = numberArg(input, 'bushels', 0);
        const moisture = numberArg(input, 'moisturePct', 0);
        const cropId = stringArg(input, 'cropId');
        const temperatureC = input.temperatureC;
        const handlingProfile = context?.catalog?.grainHandling.profiles.find(
          (profile) =>
            profile.crop_id === cropId ||
            profile.crop_id === marketCrop(cropId),
        );
        const explicitMaxMoisture = Object.hasOwn(input, 'maxMoisturePct');
        const profileSafeMoisture = handlingProfile?.safe_storage_moisture_pct;
        const maxMoisture = explicitMaxMoisture
          ? numberArg(input, 'maxMoisturePct', 15)
          : (profileSafeMoisture?.min ?? 15);
        const maxMoistureSource = explicitMaxMoisture
          ? 'caller_supplied'
          : profileSafeMoisture === null || profileSafeMoisture === undefined
            ? 'generic_default'
            : 'user_supplied_provisional_profile_minimum';
        if (
          explicitMaxMoisture &&
          (typeof input.maxMoisturePct !== 'number' ||
            !Number.isFinite(input.maxMoisturePct))
        ) {
          throw new RangeError('maxMoisturePct must be finite');
        }
        const wetHoldingWindowRequested = Object.hasOwn(input, 'temperatureC');
        if (
          wetHoldingWindowRequested &&
          (cropId.length === 0 ||
            typeof input.moisturePct !== 'number' ||
            !Number.isFinite(input.moisturePct) ||
            typeof temperatureC !== 'number' ||
            !Number.isFinite(temperatureC))
        ) {
          throw new RangeError(
            'cropId, finite moisturePct, and finite temperatureC are required for a wet-holding estimate',
          );
        }
        const grainHandlingProfile =
          handlingProfile === undefined
            ? {
                status: 'unavailable',
                reason: `No supplied grain-handling profile for ${cropId}.`,
              }
            : {
                status: 'user_supplied_provisional',
                provenance:
                  context?.catalog?.grainHandling.provenance ?? 'unavailable',
                profile: handlingProfile,
              };
        if (cropId.length > 0 && handlingProfile === undefined) {
          return {
            state,
            code: 'GRAIN_HANDLING_PROFILE_UNAVAILABLE',
            data: { grainHandlingProfile },
          };
        }
        if (
          cropId.length > 0 &&
          handlingProfile !== undefined &&
          handlingProfile.handling_class !== 'grain' &&
          handlingProfile.handling_class !== 'oilseed'
        ) {
          return {
            state,
            code: 'NON_GRAIN_STORAGE_PROFILE',
            data: { grainHandlingProfile },
          };
        }
        const estimate = estimateDrying(
          bushels,
          moisture,
          maxMoisture,
          numberArg(input, 'rateCentsPerBu', 8),
        );
        const fuelRateRange =
          handlingProfile?.propane_gal_per_bu_per_moisture_point ?? null;
        const cropFuelGallonsRange =
          fuelRateRange === null
            ? null
            : {
                min:
                  estimate.inputQuantityBu *
                  estimate.moisturePointsRemoved *
                  fuelRateRange.min,
                max:
                  estimate.inputQuantityBu *
                  estimate.moisturePointsRemoved *
                  fuelRateRange.max,
              };
        if (
          cropFuelGallonsRange !== null &&
          (!Number.isFinite(cropFuelGallonsRange.min) ||
            !Number.isFinite(cropFuelGallonsRange.max))
        ) {
          throw new RangeError(
            'crop-specific fuel estimate exceeds finite range',
          );
        }
        const bushelStorageCapacityBu = state.structures.reduce(
          (total, structure) => {
            if (structure.capacityUnit !== 'bu') return total;
            if (
              !Number.isFinite(structure.capacity) ||
              structure.capacity < 0
            ) {
              throw new RangeError(
                `structure ${structure.id} has invalid bushel capacity`,
              );
            }
            const capacity = total + structure.capacity;
            if (!Number.isFinite(capacity)) {
              throw new RangeError(
                'bushel storage capacity exceeds finite range',
              );
            }
            return capacity;
          },
          0,
        );
        const storedGrainBu = storedQuantityByUnit(state.inventory, 'bu');
        if (!Number.isFinite(storedGrainBu) || storedGrainBu < 0) {
          throw new RangeError('stored grain quantity is invalid');
        }
        const availableStorageBu = Math.max(
          0,
          bushelStorageCapacityBu - storedGrainBu,
        );
        const capacityShortfallBu = Math.max(
          0,
          estimate.outputQuantityBu - availableStorageBu,
        );
        const fitsStorage = capacityShortfallBu === 0;
        const moistureSafe = safeStorageMoisture(moisture, maxMoisture);
        const safe = moistureSafe && fitsStorage;
        const profileMoistureRange =
          handlingProfile?.typical_harvest_moisture_pct;
        const holdingHours = handlingProfile?.short_term_holding_hours;
        const holdingTemperature =
          handlingProfile?.short_term_holding_temperature_c;
        const wetHoldingWindow =
          wetHoldingWindowRequested &&
          handlingProfile !== undefined &&
          (handlingProfile.handling_class === 'grain' ||
            handlingProfile.handling_class === 'oilseed') &&
          holdingHours !== undefined &&
          holdingHours !== null &&
          holdingTemperature !== undefined &&
          holdingTemperature !== null &&
          profileMoistureRange !== undefined &&
          moisture >= profileMoistureRange.min &&
          moisture <= profileMoistureRange.max &&
          typeof temperatureC === 'number' &&
          temperatureC >= holdingTemperature.min &&
          temperatureC <= holdingTemperature.max
            ? {
                status: 'provisional',
                minSafeHours: holdingHours.min,
                maxSafeHours: holdingHours.max,
                temperatureRangeC: holdingTemperature,
                provenance: context?.catalog?.grainHandling.provenance,
              }
            : null;
        return {
          state,
          code: safe ? 'OK' : 'UNSAFE_STORAGE',
          data: {
            dryingCostCents: estimate.dryingCostCents,
            driedBushels: estimate.outputQuantityBu,
            shrinkBushels: estimate.shrinkBushels,
            moisturePointsRemoved: estimate.moisturePointsRemoved,
            targetMoisturePct: estimate.targetMoisturePct,
            targetMoistureSource: maxMoistureSource,
            dryingHours: estimate.dryingHours,
            fuelGallons: estimate.fuelGallons,
            fuelGallonsSource: 'generic_provisional_dryer_baseline',
            cropFuelGallonsRange,
            bushelStorageCapacityBu,
            storedGrainBu,
            availableStorageBu,
            capacityShortfallBu,
            moistureSafe,
            fitsStorage,
            safe,
            ...(cropId.length > 0 ? { grainHandlingProfile } : {}),
            ...(wetHoldingWindowRequested
              ? {
                  wetHoldingWindow: wetHoldingWindow ?? {
                    status: 'unavailable',
                    reason:
                      'No supplied wet-holding estimate covers this crop, moisture, and temperature.',
                  },
                }
              : {}),
          },
        };
      },
    },
  },
  {
    order: 26,
    tool: {
      name: 'store_grain',
      domain: 'storage',
      action: 'store',
      phase: 'M/A/E',
      description:
        'Assign a grain or oilseed inventory lot to an installed bushel-capacity structure.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const lotId = stringArg(input, 'lotId');
        const structureId = stringArg(input, 'structureId');
        const lot = state.inventory.find((candidate) => candidate.id === lotId);
        const structure = state.structures.find(
          (candidate) => candidate.id === structureId,
        );
        if (lot === undefined || structure === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId,
              structureId,
              reason: 'inventory lot and storage structure must exist',
            },
          };
        }

        const handlingProfile = context?.catalog?.grainHandling.profiles.find(
          (profile) =>
            profile.crop_id === lot.productId ||
            profile.crop_id === marketCrop(lot.productId),
        );
        if (handlingProfile === undefined) {
          return {
            state,
            code: 'GRAIN_HANDLING_PROFILE_UNAVAILABLE',
            data: { cropId: lot.productId },
          };
        }
        if (
          lot.unit !== 'bu' ||
          (handlingProfile.handling_class !== 'grain' &&
            handlingProfile.handling_class !== 'oilseed')
        ) {
          return {
            state,
            code: 'NON_GRAIN_STORAGE_PROFILE',
            data: {
              cropId: lot.productId,
              unit: lot.unit,
              handlingClass: handlingProfile.handling_class,
            },
          };
        }
        if (structure.capacityUnit !== 'bu') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              structureId,
              reason: 'grain requires a bushel-capacity structure',
            },
          };
        }
        if (!Number.isFinite(structure.capacity) || structure.capacity < 0) {
          throw new RangeError('storage structure capacity is invalid');
        }
        if (!Number.isFinite(lot.quantity) || lot.quantity <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId,
              reason: 'only positive-quantity grain lots can be stored',
            },
          };
        }

        const occupiedBu = storedQuantityInStructure(
          state.inventory,
          structureId,
        );
        const availableBu = storageCapacityAvailable(
          occupiedBu,
          structure.capacity,
        );
        if (lot.storageStructureId === structureId) {
          return {
            state,
            code: 'OK',
            data: {
              lotId,
              structureId,
              storedBushels: lot.quantity,
              occupiedBu,
              availableBu,
            },
          };
        }
        if (lot.storageStructureId !== undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId,
              currentStructureId: lot.storageStructureId,
              reason: 'stored lots cannot be moved without a transfer action',
            },
          };
        }
        if (lot.quantity > availableBu) {
          return {
            state,
            code: 'UNSAFE_STORAGE',
            data: {
              lotId,
              structureId,
              quantityBu: lot.quantity,
              occupiedBu,
              availableBu,
              capacityShortfallBu: lot.quantity - availableBu,
            },
          };
        }

        if (
          lot.moisturePct !== undefined &&
          lot.moisturePct !== null &&
          (!Number.isFinite(lot.moisturePct) ||
            lot.moisturePct < 0 ||
            lot.moisturePct > 100)
        ) {
          throw new RangeError(`inventory lot ${lotId} has invalid moisture`);
        }
        // Wet-into-dry averaging gate: blending across moisture bins rots the bin.
        const residentMoistures = state.inventory
          .filter(
            (candidate) =>
              candidate.storageStructureId === structureId &&
              candidate.id !== lotId,
          )
          .map((candidate) => candidate.moisturePct ?? null);
        const mixing = binMixingDecision(
          lot.moisturePct ?? null,
          residentMoistures,
        );
        if (!mixing.allowed) {
          return {
            state,
            code: 'BIN_MOISTURE_SPREAD',
            data: {
              lotId,
              structureId,
              moisturePct: lot.moisturePct ?? null,
              residentMoistures,
              spreadPct: mixing.spreadPct,
              reason: mixing.detail,
            },
          };
        }
        const safeMoistureMaximum =
          handlingProfile.safe_storage_moisture_pct?.max;
        const holdingHours = handlingProfile.short_term_holding_hours;
        let wetHolding:
          | { readonly status: 'not_required' }
          | { readonly status: 'unavailable'; readonly reason: string }
          | {
              readonly status: 'tracked';
              readonly limitHours: number;
              readonly basis: 'conservative_profile_minimum';
            };
        let wetHoldingClock: {
          wetHoldingHours?: number;
          wetHoldingLimitHours?: number;
        } = {};
        if (typeof lot.moisturePct !== 'number') {
          wetHolding = {
            status: 'unavailable',
            reason: 'lot moisture is not recorded',
          };
        } else if (
          safeMoistureMaximum === undefined ||
          safeMoistureMaximum === null
        ) {
          wetHolding = {
            status: 'unavailable',
            reason: 'profile does not define a safe-storage moisture limit',
          };
        } else if (lot.moisturePct <= safeMoistureMaximum) {
          wetHolding = { status: 'not_required' };
        } else if (
          holdingHours === undefined ||
          holdingHours === null ||
          !Number.isFinite(holdingHours.min) ||
          holdingHours.min <= 0
        ) {
          wetHolding = {
            status: 'unavailable',
            reason: 'profile does not define a positive wet-holding window',
          };
        } else {
          wetHoldingClock = {
            wetHoldingHours: 0,
            wetHoldingLimitHours: holdingHours.min,
          };
          wetHolding = {
            status: 'tracked',
            limitHours: holdingHours.min,
            basis: 'conservative_profile_minimum',
          };
        }

        return {
          state: {
            ...state,
            inventory: state.inventory.map((candidate) =>
              candidate.id === lotId
                ? {
                    ...candidate,
                    storageStructureId: structureId,
                    ...wetHoldingClock,
                  }
                : candidate,
            ),
          },
          code: 'OK',
          data: {
            lotId,
            structureId,
            storedBushels: lot.quantity,
            occupiedBu: occupiedBu + lot.quantity,
            remainingCapacityBu: availableBu - lot.quantity,
            wetHolding,
          },
        };
      },
    },
  },
];

import { estimateDrying, safeStorageMoisture } from '../../engine/drying.ts';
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
        const bushels = numberArg(input, 'bushels', 0);
        const moisture = numberArg(input, 'moisturePct', 0);
        const cropId = stringArg(input, 'cropId');
        const temperatureC = input.temperatureC;
        const handlingProfile = context?.catalog?.grainHandling.profiles.find(
          (profile) => profile.crop_id === cropId,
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
        const storedGrainBu = state.inventory.reduce(
          (total, lot) => (lot.unit === 'bu' ? total + lot.quantity : total),
          0,
        );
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
];

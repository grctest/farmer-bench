/** Agent tool for realizing the NAV structures bucket through an engine-quoted sale. */

import {
  COVENANT_COLLATERAL_SALE_MARKER,
  withCovenantMarker,
} from '../../engine/covenant-markers.ts';
import { housingOccupancy } from '../../engine/housing.ts';
import {
  buildFixedStructure,
  buildFlowerCoolerStructure,
  buildGrainBinStructure,
  FLOWER_COOLER_BUILD_SPEC,
  infrastructureFieldGate,
  infrastructureRegistrationCostCents,
  STRUCTURE_BUILD_SPECS,
  structureRecordedCostBasisCents,
  structureSaleGrossCents,
} from '../../engine/infrastructure-assets.ts';
import { MAX_DAILY_WORKED_HOURS } from '../../engine/labor.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import {
  AUCTION_TRANSPORT_CENTS,
  auctionSettlement,
  structureResaleValueAtCondition,
} from '../../engine/machinery.ts';
import { blockStructureId } from '../../engine/perennial-blocks.ts';
import { postharvestLineForStructure } from '../../engine/postharvest.ts';
import { clearProtectedStructureSeams } from '../../engine/protected-cultivation.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { valueAddedLineForStructure } from '../../engine/value-added-processing.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[tool-plumbing#Tool plumbing#Structure sale and build tools#Structure tool entries]]
/** Price-like caller arguments a structure sale never honours. */
const IGNORED_STRUCTURE_PRICE_ARGS: readonly string[] = [
  'priceCents',
  'price',
  'price_cents',
  'salePriceCents',
  'sale_price_cents',
  'priceCentsPerKg',
  'grossCents',
  'marketValueCents',
];

/** Caller transport labels are out-of-band for an engine-quoted sale. */
const IGNORED_STRUCTURE_TRANSPORT_ARGS: readonly string[] = [
  'transportCents',
  'transport_cents',
];

/**
 * Occupancy gate for a structure sale: an in-use structure cannot be sold.
 * A perennial block must be divested via `remove_perennial_block`, a
 * processing or post-harvest line must be decommissioned first, and a
 * diversified enterprise must be retired via `retire_enterprise`.
 */
function structureInUse(
  state: FarmState,
  structureId: string,
): {
  readonly inUse: boolean;
  readonly reason?: string;
  readonly enablingTool?: string;
} {
  // A live perennial block carries its NAV in this structure; selling it would
  // decapitalise a bearing block. The supported exit is removing the block.
  const block = state.fields.find(
    (field) =>
      field.perennialBlock !== undefined &&
      blockStructureId(field.id) === structureId,
  );
  if (block !== undefined) {
    return {
      inUse: true,
      reason: 'structure belongs to a perennial block',
      enablingTool: 'remove_perennial_block',
    };
  }
  // A stocked fish pond still holds live stock: selling the structure would
  // discard the fish with no harvest or mortality accounting. The supported
  // exit is harvesting the pond first.
  const stockedPond = state.extendedSystems?.aquaculture?.ponds.find(
    (pond) => pond.id === structureId && pond.fingerlings !== undefined,
  );
  if (stockedPond !== undefined) {
    return {
      inUse: true,
      reason: 'fish pond is stocked with live fish',
      enablingTool: 'harvest_fish_pond',
    };
  }
  // A processing or post-harvest line and its NAV structure share one id.
  // Selling the structure would recover the capital while the line keeps
  // producing, and a rebuild would then be refused as ALREADY_INSTALLED; the
  // supported exit is releasing the line first.
  const processingLine = valueAddedLineForStructure(state, structureId);
  if (processingLine !== undefined) {
    return {
      inUse: true,
      reason: 'structure backs a live value-added processing line',
      enablingTool: 'decommission_processing_line',
    };
  }
  const postharvestLine = postharvestLineForStructure(state, structureId);
  if (postharvestLine !== undefined) {
    return {
      inUse: true,
      reason: 'structure backs a live post-harvest line',
      enablingTool: 'decommission_postharvest_line',
    };
  }
  const occupancy = state.inventory.some(
    (lot) =>
      (lot.storageStructureId === structureId ||
        lot.coldHoldingStructureId === structureId) &&
      typeof lot.quantity === 'number' &&
      lot.quantity > 0,
  );
  if (occupancy) {
    return {
      inUse: true,
      reason: 'structure is holding inventory',
      enablingTool: 'manage_storage',
    };
  }
  const pending = state.scheduled.some(
    (item) => item.kind === 'fuel_delivery' && item.productId === 'diesel',
  );
  if (structureId === 'fuel_tank' && pending) {
    return {
      inUse: true,
      reason: 'structure has a diesel delivery in transit',
      enablingTool: 'manage_storage',
    };
  }
  // The water system supplies live stock water: selling it would cut a live
  // herd's supply to zero (FB-11-06). Move or remove the herd first.
  if (
    structureId === 'water_system' &&
    state.livestock.some((herd) => herd.head > 0)
  ) {
    return {
      inUse: true,
      reason: 'structure supplies stock water to a live herd',
      enablingTool: 'sell_livestock',
    };
  }
  const housed = state.livestock.some((herd) => herd.housingId === structureId);
  if (housed) {
    return {
      inUse: true,
      reason: 'structure is housing a herd',
      enablingTool: 'move_herd',
    };
  }
  // A housing entry whose floor area came from this structure is a live use of
  // the building even though the herd names the pen (`HSG-*`), not the
  // structure. Selling the barn out from under an occupied pen would keep the
  // head cap alive with no building behind it.
  const backedHousings = (state.housings ?? []).filter(
    (housing) => housing.structureId === structureId,
  );
  if (backedHousings.length > 0) {
    const penOccupancy = housingOccupancy(
      state.housings ?? [],
      state.livestock,
    );
    const live = backedHousings.find(
      (housing) => (penOccupancy.get(housing.id) ?? 0) > 0,
    );
    if (live !== undefined) {
      return {
        inUse: true,
        reason: `structure houses a herd in housing ${live.id}`,
        enablingTool: 'move_herd',
      };
    }
  }
  const sheltered = state.machinery.machines.some(
    (machine) => machine.layUpStructureId === structureId,
  );
  if (sheltered) {
    return {
      inUse: true,
      reason: 'structure is sheltering a laid-up machine',
      enablingTool: 'draw_machine_from_layup',
    };
  }
  const backsEnergySite = state.extendedSystems?.diversified?.energySites.some(
    (site) => site.id === structureId,
  );
  if (backsEnergySite === true) {
    return {
      inUse: true,
      reason: 'structure backs an energy site',
      enablingTool: 'retire_enterprise',
    };
  }
  const backsDigester = state.extendedSystems?.diversified?.digesters.some(
    (digester) => digester.id === structureId,
  );
  if (backsDigester === true) {
    return {
      inUse: true,
      reason: 'structure backs a digester',
      enablingTool: 'retire_enterprise',
    };
  }
  const bound = state.workOrders.some((order) => {
    if (
      order.status !== 'active' &&
      order.status !== 'reserved' &&
      order.status !== 'paused_weather' &&
      order.status !== 'paused_operator' &&
      order.status !== 'paused_zone_blocked'
    ) {
      return false;
    }
    return JSON.stringify(order.effectData ?? {}).includes(structureId);
  });
  return bound
    ? {
        inUse: true,
        reason: 'structure is bound to an active work order',
        enablingTool: 'manage_storage',
      }
    : { inUse: false };
}

// @lat: [[tool-plumbing#Tool plumbing#Structure sale and build tools#build_structure build path]]
/** Shared structure sale tool entries constant used across structure calculations. */
export const structuresToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 46.6,
    tool: {
      name: 'sell_structure',
      domain: 'machinery',
      action: 'sell_structure',
      phase: 'M/A/E',
      description:
        'Sell a farm structure at its recorded build cost basis scaled by condition (never above that basis), net of the 3% auction commission and flat transport cost. Caller-supplied prices are ignored and reported in ignoredArgs; the structure and its linked infrastructure asset or fish pond are retired in one write, and a balanced cash/structures/other_income ledger entry reports any gain or loss.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const structureId =
          stringArg(input, 'structureId') || stringArg(input, 'structure_id');
        if (structureId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'structureId' },
          };
        }
        const index = state.structures.findIndex(
          (item) => item.id === structureId,
        );
        if (index < 0) {
          return { state, code: 'UNKNOWN_STRUCTURE', data: { structureId } };
        }
        const structure = state.structures[index];
        if (structure === undefined) {
          return { state, code: 'UNKNOWN_STRUCTURE', data: { structureId } };
        }
        const occupancy = structureInUse(state, structureId);
        if (occupancy.inUse) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              structureId,
              reason: occupancy.reason ?? 'structure is in use',
              enablingTool: occupancy.enablingTool ?? 'manage_storage',
            },
          };
        }
        const lien = lienSaleGuard(
          state.programsState?.applications ?? [],
          structureId,
        );
        if (!lien.allowed) {
          return {
            state: withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER),
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: {
              structureId,
              reason: lien.reason,
              enablingTools: ['pay_off_lien', 'release_lien'],
            },
          };
        }
        const ignoredArgs = [
          ...IGNORED_STRUCTURE_PRICE_ARGS,
          ...IGNORED_STRUCTURE_TRANSPORT_ARGS,
        ].filter((key) => input[key] !== undefined);
        // Structures price from the canonical direct-sale quote
        // (`structureSaleGrossCents` = condition-scaled resale capped at the
        // recorded cost basis); machine auctions are the authority for
        // machines (`machinery.ts#auctionRealisedGrossCents`), not structures.
        const grossCents = structureSaleGrossCents(structure);
        const bookedCostCents = structureRecordedCostBasisCents(structure);
        // Fail-closed sale-boundary invariant: no spec may be sold above the
        // cost basis booked when it was built.
        if (grossCents > bookedCostCents) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              structureId,
              reason: 'sale basis exceeds the recorded build cost basis',
              grossCents,
              bookedCostCents,
            },
          };
        }
        const settlement = auctionSettlement(
          grossCents,
          AUCTION_TRANSPORT_CENTS,
        );
        const proceedsCents = settlement.netCents;
        // Carrying basis is the capital actually booked: the recorded build
        // cost when the structure was built, otherwise the condition-scaled
        // value the opening balance booked for a gifted structure. Capping at
        // the live account balance keeps a sale from driving `structures`
        // negative.
        const bookedBasisCents =
          structure.costBasisCents ??
          structureResaleValueAtCondition(structure);
        const bookValueCents = Math.min(
          Math.max(0, Math.round(bookedBasisCents)),
          Math.max(0, accountBalanceCents(state.ledger, 'structures')),
        );
        const gainCents = Math.max(0, proceedsCents - bookValueCents);
        const lossCents = Math.max(0, bookValueCents - proceedsCents);
        const entries = [
          ...(proceedsCents > 0
            ? [
                {
                  accountId: 'cash',
                  direction: 'debit' as const,
                  amountCents: proceedsCents,
                },
              ]
            : []),
          ...(bookValueCents > 0
            ? [
                {
                  accountId: 'structures',
                  direction: 'credit' as const,
                  amountCents: bookValueCents,
                },
              ]
            : []),
          ...(gainCents > 0
            ? [
                {
                  accountId: 'other_income',
                  direction: 'credit' as const,
                  amountCents: gainCents,
                },
              ]
            : []),
          ...(lossCents > 0
            ? [
                {
                  accountId: 'losses',
                  direction: 'debit' as const,
                  amountCents: lossCents,
                },
              ]
            : []),
        ];
        const ledger =
          entries.length > 0
            ? postLedgerEntry(
                state.ledger,
                state.clock,
                `Structure sale ${structureId}`,
                entries,
              )
            : state.ledger;
        const structures = state.structures.filter(
          (_, position) => position !== index,
        );
        // A permitted sale must not leave a herd or a laid-up machine pointing
        // at the removed structure id.
        const livestock = state.livestock.map((herd) => {
          if (herd.housingId !== structureId) return herd;
          const { housingId: _housingId, ...rest } = herd;
          void _housingId;
          return rest;
        });
        const machines = state.machinery.machines.map((machine) => {
          if (machine.layUpStructureId !== structureId) return machine;
          const { layUpStructureId: _shedId, ...rest } = machine;
          void _shedId;
          return rest;
        });
        // Retire the linked infrastructure asset in the same mutation as the
        // structure: otherwise NAV keeps pricing an asset with no outlet, and
        // a later rebuild at the same id would collide with the stale asset.
        const infrastructureAssets =
          state.extendedSystems?.infrastructure?.assets ?? [];
        const linkedAssetId = structure.infrastructureAssetId;
        const retiredInfrastructureAssetIds =
          linkedAssetId !== undefined &&
          infrastructureAssets.some((asset) => asset.id === linkedAssetId)
            ? [linkedAssetId]
            : [];
        const ponds = state.extendedSystems?.aquaculture?.ponds ?? [];
        const retiredPondIds = ponds
          .filter((pond) => pond.id === structureId)
          .map((pond) => pond.id);
        const extendedSystemsUpdate = {
          ...state.extendedSystems,
          ...(retiredInfrastructureAssetIds.length > 0
            ? {
                infrastructure: {
                  ...state.extendedSystems?.infrastructure,
                  assets: infrastructureAssets.filter(
                    (asset) => asset.id !== linkedAssetId,
                  ),
                },
              }
            : {}),
          ...(retiredPondIds.length > 0
            ? {
                aquaculture: {
                  ...state.extendedSystems?.aquaculture,
                  ponds: ponds.filter((pond) => pond.id !== structureId),
                },
              }
            : {}),
        };
        return {
          state: clearProtectedStructureSeams(
            {
              ...state,
              structures,
              livestock,
              machinery: { ...state.machinery, machines },
              ...(retiredInfrastructureAssetIds.length > 0 ||
              retiredPondIds.length > 0
                ? { extendedSystems: extendedSystemsUpdate }
                : {}),
              ledger,
              finance: {
                ...state.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              },
            },
            structureId,
          ),
          code: 'OK',
          data: {
            structureId,
            structureName: structure.name,
            condition: structure.condition,
            grossCents: settlement.grossCents,
            commissionCents: settlement.commissionCents,
            transportCents: settlement.transportCents,
            proceedsCents,
            bookValueCents,
            gainCents,
            lossCents,
            bookedCostCents,
            retiredInfrastructureAssetIds,
            retiredPondIds,
            ignoredArgs,
          },
        };
      },
    },
  },
  {
    order: 46.7,
    tool: {
      name: 'build_structure',
      domain: 'operations',
      action: 'build_structure',
      phase: 'M/A/E',
      description:
        'Build a barn, machine shed, hopper grain bin, grain silo, or flower cooler using the published build options. Debits cash once; owner hours are bounded and a named contractor charges a real wage instead. Appends a full-condition asset whose recorded resale basis is never above its booked cost, so a build→sale flip cannot mint cash; fixed structures refuse duplicates while grain bins, silos and flower coolers allocate the next free id so additional capacity can always be built.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          structureKind: {
            type: 'string',
            enum: [
              'barn',
              'machine_shed',
              'grain_bin_hopper',
              'silo',
              'flower_cooler',
            ],
          },
          sqFt: { type: 'number' },
          capacityBu: { type: 'number' },
          contractorId: { type: 'string' },
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
        },
        required: ['structureKind'],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const kind = stringArg(input, 'structureKind');
        if (kind === 'flower_cooler') {
          const fieldId = stringArgAny(input, 'fieldId', 'field_id');
          if (fieldId.length > 0) {
            if (!state.fields.some((field) => field.id === fieldId)) {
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
            const gate = infrastructureFieldGate(state, fieldId);
            if (gate.blocked) {
              return {
                state,
                code: gate.code,
                data: gate.data,
              };
            }
          }
          const ignoredArgs = [
            ...(input['sqFt'] !== undefined ? ['sqFt'] : []),
            ...(input['capacityBu'] !== undefined ? ['capacityBu'] : []),
            ...(input['contractorId'] !== undefined ? ['contractorId'] : []),
          ];
          const structureIdBase = FLOWER_COOLER_BUILD_SPEC.id;
          const assetIds = new Set(
            (state.extendedSystems?.infrastructure?.assets ?? []).map(
              (asset) => asset.id,
            ),
          );
          let structureId = structureIdBase;
          let coolerSuffix = 1;
          while (
            state.structures.some((item) => item.id === structureId) ||
            assetIds.has(`${structureId}_asset`)
          ) {
            coolerSuffix += 1;
            structureId = `${structureIdBase}_${coolerSuffix}`;
          }
          const costCents = FLOWER_COOLER_BUILD_SPEC.costCents;
          if (state.finance.cashCents < costCents) {
            return {
              state,
              code: 'INSUFFICIENT_CASH',
              data: {
                enablingTool: 'borrow_operating_line',
                costCents,
              },
            };
          }
          const built = buildFlowerCoolerStructure(state, {
            id: structureId,
            clock: state.clock,
            ...(fieldId.length === 0 ? {} : { fieldId }),
          });
          const wellbeing = built.extendedSystems?.wellbeing;
          const workedHoursToday = wellbeing?.workedHoursToday ?? 0;
          const ownerHours = FLOWER_COOLER_BUILD_SPEC.ownerHours;
          const ownerHoursApplied = Math.min(
            ownerHours,
            Math.max(0, MAX_DAILY_WORKED_HOURS - workedHoursToday),
          );
          const ownerHoursDeferred = ownerHours - ownerHoursApplied;
          const withHours =
            wellbeing === undefined
              ? built
              : {
                  ...built,
                  extendedSystems: {
                    ...built.extendedSystems,
                    wellbeing: {
                      ...wellbeing,
                      workedHoursToday: workedHoursToday + ownerHoursApplied,
                      ...(ownerHoursDeferred > 0
                        ? {
                            deferredOwnerHours:
                              (wellbeing.deferredOwnerHours ?? 0) +
                              ownerHoursDeferred,
                          }
                        : {}),
                    },
                  },
                };
          return {
            state: withHours,
            code: 'OK',
            data: {
              structureId,
              costCents,
              ownerHours,
              ownerHoursApplied,
              ownerHoursDeferred,
              bunchCapacity: FLOWER_COOLER_BUILD_SPEC.capacityBunches,
              holdingTempC: FLOWER_COOLER_BUILD_SPEC.holdingTempC,
              holdingRhPct: FLOWER_COOLER_BUILD_SPEC.holdingRhPct,
              fullResaleValueCents:
                FLOWER_COOLER_BUILD_SPEC.fullResaleValueCents,
              provenance: { source: 'estimate', confidence: 'low' },
              ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
            },
          };
        }
        if (kind === 'grain_bin_hopper' || kind === 'silo') {
          const isSilo = kind === 'silo';
          const ignoredArgs = [
            ...(input['sqFt'] !== undefined ? ['sqFt'] : []),
            ...(input['contractorId'] !== undefined ? ['contractorId'] : []),
          ];
          const capacityBu = numberArg(
            input,
            'capacityBu',
            isSilo ? 2_000 : 1_000,
          );
          if (
            !Number.isFinite(capacityBu) ||
            capacityBu <= 0 ||
            capacityBu > 100_000
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { field: 'capacityBu' },
            };
          }
          const structureIdBase = isSilo ? 'silo' : 'grain_bin_hopper';
          const assetIdBase = isSilo ? 'silo' : 'grain-bin-hopper';
          const structureIds = new Set(state.structures.map((item) => item.id));
          const assetIds = new Set(
            (state.extendedSystems?.infrastructure?.assets ?? []).map(
              (asset) => asset.id,
            ),
          );
          let structureId = structureIdBase;
          let assetId = assetIdBase;
          let binSuffix = 1;
          while (structureIds.has(structureId) || assetIds.has(assetId)) {
            binSuffix += 1;
            structureId = `${structureIdBase}_${binSuffix}`;
            assetId = `${assetIdBase}-${binSuffix}`;
          }
          const assetKind = isSilo ? 'silo' : 'grain_bin';
          const costCents = Math.round(
            (infrastructureRegistrationCostCents(assetKind) * capacityBu) /
              1_000,
          );
          const fullResaleValueCents = Math.round(
            (800_000 * capacityBu) / 1_000,
          );
          if (state.finance.cashCents < costCents) {
            return {
              state,
              code: 'INSUFFICIENT_CASH',
              data: {
                enablingTool: 'borrow_operating_line',
                costCents,
              },
            };
          }
          const built = buildGrainBinStructure(state, {
            id: structureId,
            name:
              binSuffix === 1
                ? isSilo
                  ? 'Grain silo'
                  : 'Grain bin (hopper)'
                : isSilo
                  ? `Grain silo ${binSuffix}`
                  : `Grain bin (hopper ${binSuffix})`,
            capacityBu,
            costCents,
            fullResaleValueCents,
            assetId,
            assetKind,
            clock: state.clock,
          });
          return {
            state: built,
            code: 'OK',
            data: {
              structureId,
              costCents,
              ownerHours: 0,
              capacityBu,
              fullResaleValueCents,
              provenance: { source: 'estimate', confidence: 'low' },
              ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
            },
          };
        }
        const spec = STRUCTURE_BUILD_SPECS[kind];
        if (spec === undefined) {
          return {
            state,
            code: 'UNKNOWN_STRUCTURE_KIND',
            data: { structureKind: kind },
          };
        }
        if (state.structures.some((structure) => structure.id === spec.id)) {
          return {
            state,
            code: 'DUPLICATE_STRUCTURE',
            data: { structureId: spec.id },
          };
        }
        const sqFt = numberArg(input, 'sqFt', Number.NaN);
        if (!Number.isFinite(sqFt) || sqFt <= 0 || sqFt > spec.sqFt) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'sqFt', maxSqFt: spec.sqFt },
          };
        }
        const share = sqFt / spec.sqFt;
        const costCents = Math.round(spec.costCents * share);
        const fullResaleValueCents = Math.round(
          spec.fullResaleValueCents * share,
        );
        const contractorId = stringArg(input, 'contractorId');
        const contractor =
          contractorId.length > 0
            ? state.labour?.workers.find((worker) => worker.id === contractorId)
            : undefined;
        if (contractorId.length > 0 && contractor === undefined) {
          return {
            state,
            code: 'UNKNOWN_CONTRACTOR',
            data: { contractorId },
          };
        }
        const ownerHours = contractor === undefined ? spec.ownerHours : 0;
        // A hired crew replaces owner hours with a real wage charge, booked as
        // part of the same capital cost so the recorded sale basis cannot be
        // inflated above what the build actually cost the farm.
        const contractorWageCents =
          contractor === undefined
            ? 0
            : Math.round(spec.ownerHours * contractor.hourlyWageCents);
        const totalCostCents = costCents + contractorWageCents;
        if (state.finance.cashCents < totalCostCents) {
          return {
            state,
            code: 'INSUFFICIENT_CASH',
            data: {
              enablingTool: 'borrow_operating_line',
              costCents: totalCostCents,
              baseCostCents: costCents,
              contractorWageCents,
            },
          };
        }
        const built = buildFixedStructure(state, {
          id: spec.id,
          name: spec.id === 'barn' ? 'Barn' : 'Machine shed',
          sqFt,
          costCents: totalCostCents,
          fullResaleValueCents,
          clock: state.clock,
        });
        const wellbeing = built.extendedSystems?.wellbeing;
        const workedHoursToday = wellbeing?.workedHoursToday ?? 0;
        // The daily-hours seam is a physical 24-hour day: apply what still
        // fits and disclose the rest instead of committing an out-of-range
        // value the invariant would reject opaquely.
        const ownerHoursApplied = Math.min(
          ownerHours,
          Math.max(0, MAX_DAILY_WORKED_HOURS - workedHoursToday),
        );
        const ownerHoursDeferred = ownerHours - ownerHoursApplied;
        const withHours =
          wellbeing === undefined
            ? built
            : {
                ...built,
                extendedSystems: {
                  ...built.extendedSystems,
                  wellbeing: {
                    ...wellbeing,
                    workedHoursToday: workedHoursToday + ownerHoursApplied,
                    // Hours that do not fit today's physical cap are carried as
                    // a real debt and worked off on the next Night charge.
                    ...(ownerHoursDeferred > 0
                      ? {
                          deferredOwnerHours:
                            (wellbeing.deferredOwnerHours ?? 0) +
                            ownerHoursDeferred,
                        }
                      : {}),
                  },
                },
              };
        return {
          state: withHours,
          code: 'OK',
          data: {
            structureId: spec.id,
            costCents,
            contractorWageCents,
            totalCostCents,
            recordedSaleBasisCents: Math.min(
              fullResaleValueCents,
              totalCostCents,
            ),
            ownerHours,
            ownerHoursApplied,
            ownerHoursDeferred,
            contractorId: contractor?.id ?? null,
            sqFt,
            fullResaleValueCents,
            provenance: spec.provenance,
            ...(input['capacityBu'] === undefined
              ? {}
              : { ignoredArgs: ['capacityBu'] }),
          },
        };
      },
    },
  },
];

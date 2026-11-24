/** Defines agent tools for leasing and managing farm land agreements. */
import { errorMessage } from '../../core/errors.ts';
import { uniqueNoticeId } from '../../core/ids.ts';

import { STORY_COUNTY_LAND } from '../../engine/calibrated-finance.ts';
import {
  COVENANT_COLLATERAL_SALE_MARKER,
  withCovenantMarker,
} from '../../engine/credit.ts';
import {
  CROP_SHARE_KIND,
  createLeaseAgreement,
  cropShareSettlement,
  GRAZING_ACRES_PER_AUM,
  LEASE_INSTALLMENT_DAYS,
  type LeaseStructure,
  leaseStructureSettlement,
} from '../../engine/lease-engine.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import {
  grazingLeaseCents,
  parcelCapitalGainCents,
  parcelClosingCostsCents,
  parcelCostBasisCents,
  parcelSaleNetCashCents,
  parcelSaleQuoteCents,
} from '../../engine/parcel-transfers.ts';
import {
  programStackingAllowed,
  programStackingConflict,
} from '../../engine/programs.ts';
import { createSoil, type SoilTexture } from '../../engine/soil.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
} from '../registry-types.ts';

/** Provisional CRP rental payment (cents/acre/year). */
export const CRP_PAYMENT_CENTS_PER_ACRE = 15000;

/** Notice code emitted when a termination notice is filed. */
const LEASE_NOTICE_GIVEN_CODE = 'LEASE_NOTICE_GIVEN';

/** Bookkeeping keys that are not programme elections for stacking checks. */
const NON_PROGRAM_APPLICATION_PREFIXES = [
  'acreage_report:',
  'filed:',
  'applied:',
  'compliance_penalized:',
  'compliance_audited:',
  'certification_audited:',
  'fsa_paid:',
  'fsa_election_day:',
  'fsa_acreage_day:',
  'lease_notice:',
  'arc_base:',
  'program_doc:',
  'program_docs_closed:',
  'missing:',
] as const;

/** Lease structures accepted by the creation tools. */
const LEASE_STRUCTURES: ReadonlySet<string> = new Set([
  'fixed',
  'flex',
  'crop_share',
  'grazing',
]);

/** Provisional soil texture proxy for a catalog soil class. */
function soilTextureForClass(soilClass: string): SoilTexture {
  if (soilClass.startsWith('A')) return 'silt_loam';
  if (soilClass.startsWith('C')) return 'clay_loam';
  return 'loam';
}

function standBlocksLandSale(stand: {
  readonly stage: string;
  readonly valuation?: { readonly kind?: string };
}): boolean {
  return stand.stage !== 'failed' && stand.valuation?.kind !== 'perennial';
}

/** Monotonic field id that survives sell-then-rebuy pivots. */
function nextFieldId(state: {
  readonly fields: readonly { readonly id: string }[];
}): string {
  let largest = 0;
  for (const field of state.fields) {
    const match = /^F-(\d+)$/.exec(field.id);
    if (match !== null) largest = Math.max(largest, Number(match[1]));
  }
  return `F-${String(largest + 1).padStart(3, '0')}`;
}

// @lat: [[tool-catalog#Tool catalog#Money and risk]]
/** Shared leases tool entries constant used across leases calculations. */
export const leasesToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 28,
    tool: {
      name: 'create_lease',
      domain: 'leases',
      action: 'create',
      phase: 'M/A/E',
      description:
        'Lease a catalog parcel for cash rent. Requires parcelId; materializes a leased parcel and a plantable field. Rent defaults to the Story County cash-rent band when no rate is supplied.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const parcelId = stringArgAny(input, 'parcelId', 'parcel_id');
        if (parcelId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'parcelId', reason: 'a catalog parcel is required' },
          };
        }
        const parcel = context?.catalog?.parcels.parcels.find(
          (candidate) => candidate.id === parcelId,
        );
        if (parcel === undefined) {
          return { state, code: 'UNKNOWN_PARCEL', data: { parcelId } };
        }
        if (state.land.parcels.some((held) => held.parcelId === parcel.id)) {
          return { state, code: 'ALREADY_HELD', data: { parcelId } };
        }
        const acres = numberArg(input, 'acres', parcel.acres);
        if (!Number.isFinite(acres) || acres <= 0 || acres > parcel.acres) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'acres', acres, parcelAcres: parcel.acres },
          };
        }
        const annualRentCentsPerAcre = numberArg(
          input,
          'annualRentCentsPerAcre',
          STORY_COUNTY_LAND.cashRentCentsPerAcre.overall,
        );
        if (
          !Number.isFinite(annualRentCentsPerAcre) ||
          annualRentCentsPerAcre <= 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'annualRentCentsPerAcre', annualRentCentsPerAcre },
          };
        }
        const structureRaw = stringArg(input, 'structure') || 'fixed';
        if (!LEASE_STRUCTURES.has(structureRaw)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'structure', structure: structureRaw },
          };
        }
        const structure = structureRaw as LeaseStructure;
        const lease = createLeaseAgreement({
          leaseId:
            stringArg(input, 'leaseId') ||
            `LEASE-${(state.leases?.agreements.length ?? 0) + 1}`,
          acres,
          annualRentCentsPerAcre,
          structure,
          parcelId: parcel.id,
          source: 'negotiated',
        });
        const fieldId = nextFieldId(state);
        const sideM = Math.max(10, Math.round(Math.sqrt(acres * 4046.8564224)));
        return {
          state: {
            ...state,
            leases: {
              agreements: [...(state.leases?.agreements ?? []), lease],
            },
            land: {
              parcels: [
                ...state.land.parcels,
                {
                  parcelId: parcel.id,
                  acres,
                  soilClass: parcel.soil_class,
                  tenure: 'leased' as const,
                  annualRentCents: lease.annualRentCents,
                },
              ],
            },
            fields: [
              ...state.fields,
              {
                id: fieldId,
                parcelId: parcel.id,
                acres,
                widthM: sideM,
                lengthM: sideM,
                soilClass: parcel.soil_class,
                trafficable: true,
                gddAccrued: 0,
                soil: createSoil(soilTextureForClass(parcel.soil_class)),
              },
            ],
          },
          code: 'OK',
          data: { ...lease, fieldId },
        };
      },
    },
  },
  {
    order: 29,
    tool: {
      name: 'buy_land',
      domain: 'leases',
      action: 'buy_land',
      phase: 'M/A/E',
      description:
        'Buy a catalog parcel at market value plus closing costs for cash; adds owned acres, market value, and a new square field.',
      invoke: (state, args, context: ToolInvocationContext | undefined) => {
        const input = asRecord(args);
        const parcelId = stringArgAny(input, 'parcelId', 'parcel_id');
        const parcel = context?.catalog?.parcels.parcels.find(
          (candidate) => candidate.id === parcelId,
        );
        if (parcel === undefined) {
          return { state, code: 'UNKNOWN_PARCEL', data: { parcelId } };
        }
        if (parcel.purchase_price_cents_per_acre === null) {
          return {
            state,
            code: 'NOT_FOR_SALE',
            data: { parcelId, reason: 'parcel has no listed purchase price' },
          };
        }
        if (state.land.parcels.some((held) => held.parcelId === parcel.id)) {
          return {
            state,
            code: 'ALREADY_HELD',
            data: { parcelId, reason: 'parcel is already leased or owned' },
          };
        }
        const priceCents = parcel.purchase_price_cents_per_acre * parcel.acres;
        if (!Number.isSafeInteger(priceCents) || priceCents <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { priceCents } };
        }
        const closingCostsCents = parcelClosingCostsCents(priceCents);
        const totalCents = priceCents + closingCostsCents;
        if (state.finance.cashCents < totalCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              requiredCents: totalCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Buy land ${parcel.id}`,
          [
            {
              accountId: 'land',
              direction: 'debit',
              amountCents: totalCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: totalCents,
            },
          ],
        );
        const sideM = Math.max(
          10,
          Math.round(Math.sqrt(parcel.acres * 4046.8564224)),
        );
        const fieldId = nextFieldId(state);
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            land: {
              parcels: [
                ...state.land.parcels,
                {
                  parcelId: parcel.id,
                  acres: parcel.acres,
                  soilClass: parcel.soil_class,
                  tenure: 'owned' as const,
                  annualRentCents: null,
                  marketValueCents: totalCents,
                },
              ],
            },
            fields: [
              ...state.fields,
              {
                id: fieldId,
                parcelId: parcel.id,
                acres: parcel.acres,
                widthM: sideM,
                lengthM: sideM,
                soilClass: parcel.soil_class,
                trafficable: true,
                gddAccrued: 0,
                soil: createSoil(soilTextureForClass(parcel.soil_class)),
              },
            ],
          },
          code: 'OK',
          data: {
            parcelId: parcel.id,
            acres: parcel.acres,
            priceCents,
            closingCostsCents,
            totalCents,
            fieldId,
          },
        };
      },
    },
  },
  {
    order: 29.2,
    tool: {
      name: 'sell_land',
      domain: 'leases',
      action: 'sell_land',
      phase: 'M/A/E',
      description:
        'Sell an owned parcel at the engine-quoted market price net of sale closing costs; the capital gain against the recorded basis is posted to other_income. Caller-supplied salePriceCents/costBasisCents are ignored. Blocked only while a live growing annual crop occupies the parcel.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const parcelId = stringArgAny(input, 'parcelId', 'parcel_id');
        const held = state.land.parcels.find(
          (parcel) => parcel.parcelId === parcelId,
        );
        if (held === undefined) {
          return { state, code: 'UNKNOWN_PARCEL', data: { parcelId } };
        }
        const lien = lienSaleGuard(
          state.programsState?.applications ?? [],
          parcelId,
        );
        if (!lien.allowed) {
          return {
            state: withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER),
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: {
              parcelId,
              reason: lien.reason,
              enablingTool: 'release_lien',
            },
          };
        }
        if (held.tenure !== 'owned') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { parcelId, reason: 'only owned parcels can be sold' },
          };
        }
        const clearingKeys = [
          'salePriceCents',
          'sale_price_cents',
          'costBasisCents',
          'cost_basis_cents',
        ];
        const ignoredArgs = clearingKeys.filter(
          (key) => input[key] !== undefined,
        );
        const clearingStand = state.fields.find(
          (field) =>
            field.parcelId === parcelId &&
            field.cropStand !== undefined &&
            standBlocksLandSale(field.cropStand),
        );
        if (clearingStand !== undefined) {
          const stand = clearingStand.cropStand;
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              parcelId,
              fieldId: clearingStand.id,
              reason: 'a growing crop stand occupies the parcel',
              rejectionCode: 'CROP_STAND_BLOCKS_SALE',
              standStage: stand?.stage,
              enablingTool: 'terminate_crop',
              enablingArgs: {
                fieldId: clearingStand.id,
                ...(stand?.cropId === undefined
                  ? {}
                  : { cropId: stand.cropId }),
              },
              alternativeEnablingTool: 'harvest_field',
            },
          };
        }
        const clearedStands = state.fields
          .filter(
            (field) =>
              field.parcelId === parcelId && field.cropStand !== undefined,
          )
          .map((field) => ({
            fieldId: field.id,
            stage: field.cropStand?.stage,
            kind: field.cropStand?.valuation?.kind,
          }));
        const catalogParcel = context?.catalog?.parcels.parcels.find(
          (candidate) => candidate.id === parcelId,
        );
        const pricingInput = {
          marketValueCents: held.marketValueCents,
          purchasePriceCentsPerAcre:
            catalogParcel?.purchase_price_cents_per_acre,
          acres: held.acres,
        };
        const salePriceCents = parcelSaleQuoteCents(pricingInput);
        if (!Number.isSafeInteger(salePriceCents) || salePriceCents <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'parcelId',
              reason: 'no engine sale quote is available for the parcel',
              parcelId,
            },
          };
        }
        const costBasisCents = parcelCostBasisCents(pricingInput);
        if (!Number.isSafeInteger(costBasisCents) || costBasisCents < 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'parcelId',
              reason: 'no engine cost basis is available for the parcel',
              parcelId,
            },
          };
        }
        const capitalGainCents = parcelCapitalGainCents(
          salePriceCents,
          costBasisCents,
        );
        const closingCostsCents = parcelClosingCostsCents(salePriceCents);
        const netCashCents = parcelSaleNetCashCents(salePriceCents);
        const bookBasisCents = Math.min(costBasisCents, salePriceCents);
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Sell land ${parcelId} (gain ${capitalGainCents}c)`,
          [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: netCashCents,
            },
            {
              accountId: 'professional_fees',
              direction: 'debit',
              amountCents: closingCostsCents,
            },
            {
              accountId: 'land',
              direction: 'credit',
              amountCents: bookBasisCents,
            },
            ...(capitalGainCents > 0
              ? [
                  {
                    accountId: 'other_income',
                    direction: 'credit' as const,
                    amountCents: capitalGainCents,
                  },
                ]
              : []),
          ],
        );
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            land: {
              parcels: state.land.parcels.filter(
                (parcel) => parcel.parcelId !== parcelId,
              ),
            },
            fields: state.fields.filter((field) => field.parcelId !== parcelId),
          },
          code: 'OK',
          data: {
            parcelId,
            acres: held.acres,
            salePriceCents,
            costBasisCents,
            capitalGainCents,
            closingCostsCents,
            netCashCents,
            priceSource: 'engine_quote',
            basisSource: 'parcel_state',
            ignoredArgs,
            callerPricing: {
              status: ignoredArgs.length > 0 ? 'ignored' : 'not_supplied',
              reason:
                'caller pricing not accepted; engine quote and recorded basis used',
            },
            clearedStands,
          },
        };
      },
    },
  },
  {
    order: 29.3,
    tool: {
      name: 'lease_pasture',
      domain: 'leases',
      action: 'lease_pasture',
      phase: 'M/A/E',
      description:
        'Take a pasture or grazing lease priced per acre or per AUM; records a lease agreement for the grazing term.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const rawAcres = input['acres'];
        const rawRateAcre =
          input['rateCentsPerAcre'] ?? input['rate_cents_per_acre'];
        const rawAum = input['animalUnitMonths'] ?? input['animal_unit_months'];
        const rawRateAum =
          input['rateCentsPerAum'] ?? input['rate_cents_per_aum'];
        let annualRentCents: number;
        try {
          annualRentCents = grazingLeaseCents({
            ...(typeof rawAcres === 'number' ? { acres: rawAcres } : {}),
            ...(typeof rawRateAcre === 'number'
              ? { rateCentsPerAcre: rawRateAcre }
              : {}),
            ...(typeof rawAum === 'number' ? { animalUnitMonths: rawAum } : {}),
            ...(typeof rawRateAum === 'number'
              ? { rateCentsPerAum: rawRateAum }
              : {}),
          });
        } catch {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: 'grazing leases price by acres or by AUM, not both',
            },
          };
        }
        if (annualRentCents <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'grazing lease rent must be positive' },
          };
        }
        const perAum =
          typeof rawAum === 'number' &&
          rawAum > 0 &&
          typeof rawRateAum === 'number' &&
          rawRateAum > 0;
        const quotedAcres =
          typeof rawAcres === 'number' && rawAcres > 0
            ? rawAcres
            : perAum
              ? Math.round(rawAum * GRAZING_ACRES_PER_AUM * 100) / 100
              : 0;
        const requestedFieldId = stringArgAny(input, 'fieldId', 'field_id');
        const boundField = state.fields.find(
          (field) => field.id === requestedFieldId,
        );
        const acres = boundField === undefined ? quotedAcres : boundField.acres;
        if (!Number.isFinite(acres) || acres <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'grazing lease needs positive acres or AUM' },
          };
        }
        const leaseId =
          stringArg(input, 'leaseId') ||
          `PASTURE-${(state.leases?.agreements.length ?? 0) + 1}`;
        const parcelId =
          boundField?.parcelId ??
          stringArgAny(input, 'parcelId', 'parcel_id') ??
          `GRAZING-${leaseId}`;
        const fieldId = boundField?.id ?? nextFieldId(state);
        const lease = createLeaseAgreement({
          leaseId,
          acres,
          annualRentCentsPerAcre: Math.max(
            1,
            Math.round(annualRentCents / acres),
          ),
          annualRentCents,
          structure: 'grazing',
          parcelId,
          basis: perAum ? 'per_aum' : 'per_acre',
          ...(perAum
            ? { animalUnitMonths: rawAum, rateCentsPerAum: rawRateAum }
            : {}),
          pastureFieldId: fieldId,
          source: 'negotiated',
        });
        const fields = state.fields.map((field) =>
          field.id === fieldId
            ? {
                ...field,
                pastureAcres: Math.min(field.acres, acres),
                forageKgHa: field.forageKgHa ?? 1500,
              }
            : field,
        );
        const sideM = Math.max(10, Math.round(Math.sqrt(acres * 4046.8564224)));
        const materialized =
          boundField === undefined
            ? [
                ...fields,
                {
                  id: fieldId,
                  parcelId,
                  acres,
                  widthM: sideM,
                  lengthM: sideM,
                  soilClass: 'loam',
                  trafficable: true,
                  gddAccrued: 0,
                  soil: createSoil('loam' as SoilTexture),
                  pastureAcres: acres,
                  forageKgHa: 1500,
                },
              ]
            : fields;
        const parcels = state.land.parcels.some(
          (parcel) => parcel.parcelId === parcelId,
        )
          ? state.land.parcels
          : [
              ...state.land.parcels,
              {
                parcelId,
                acres,
                soilClass: 'loam',
                tenure: 'leased' as const,
                annualRentCents: lease.annualRentCents,
              },
            ];
        return {
          state: {
            ...state,
            leases: {
              agreements: [...(state.leases?.agreements ?? []), lease],
            },
            fields: materialized,
            land: { ...state.land, parcels },
          },
          code: 'OK',
          data: { ...lease, fieldId, pastureAcres: acres },
        };
      },
    },
  },
  {
    order: 29.5,
    tool: {
      name: 'settle_crop_share',
      domain: 'leases',
      action: 'settle_crop_share',
      phase: 'M/A/E',
      description:
        'Schedule a crop-share or flex lease settlement; the Night pass delivers bushels x share as a crop_sales split (crop-share) or posts flex rent. The lease structure is derived from the agreement, so fixed leases cannot be double-charged.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          leaseId: { type: 'string' },
          lease_id: { type: 'string' },
          structure: { type: 'string' },
          commodityCycleIndex: { type: 'number' },
          flexSharePct: { type: 'number' },
          revenueCents: { type: 'number' },
          triggerCents: { type: 'number' },
          bonusSharePct: { type: 'number' },
          bushels: { type: 'number' },
          quantity: { type: 'number' },
          priceCentsPerUnit: { type: 'number' },
          price: { type: 'number' },
          landlordSharePct: { type: 'number' },
          inputCostCents: { type: 'number' },
        },
        allOf: [
          {
            anyOf: [
              {
                required: ['leaseId'],
                properties: { leaseId: { type: 'string' } },
              },
              {
                required: ['lease_id'],
                properties: { lease_id: { type: 'string' } },
              },
            ],
          },
        ],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const leaseId =
          stringArg(input, 'leaseId') || stringArg(input, 'lease_id');
        const agreement = (state.leases?.agreements ?? []).find(
          (candidate) => candidate.leaseId === leaseId,
        );
        if (agreement === undefined) {
          return {
            state,
            code: 'UNKNOWN_LEASE',
            data: { leaseId },
          };
        }
        const structure = agreement.structure ?? 'fixed';
        if (structure !== 'crop_share' && structure !== 'flex') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              leaseId,
              structure,
              reason: 'only crop_share and flex leases settle through shares',
            },
          };
        }
        const id = `CS-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}`;
        if (structure === 'flex') {
          const cycle = numberArg(input, 'commodityCycleIndex', 1);
          const flexPct = numberArg(input, 'flexSharePct', 50);
          const rawRevenue = input['revenueCents'];
          const rawTrigger = input['triggerCents'];
          const bonusSharePct = numberArg(input, 'bonusSharePct', flexPct);
          const hasTrigger =
            typeof rawRevenue === 'number' &&
            Number.isSafeInteger(rawRevenue) &&
            rawRevenue >= 0 &&
            typeof rawTrigger === 'number' &&
            Number.isSafeInteger(rawTrigger) &&
            rawTrigger >= 0;
          let landlordCents = 0;
          try {
            landlordCents = leaseStructureSettlement({
              structure: 'flex',
              annualRentCents: agreement.annualRentCents,
              commodityCycleIndex: cycle,
              flexSharePct: flexPct,
              ...(hasTrigger
                ? {
                    revenueCents: rawRevenue,
                    triggerCents: rawTrigger,
                    bonusSharePct,
                  }
                : {}),
            }).landlordCents;
          } catch (error) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { message: errorMessage(error) },
            };
          }
          if (landlordCents <= 0) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { reason: 'flex settlement is empty' },
            };
          }
          return {
            state: {
              ...state,
              scheduled: [
                ...state.scheduled,
                {
                  id,
                  dueDay: state.clock.day,
                  dueYearIndex: state.clock.yearIndex,
                  kind: CROP_SHARE_KIND,
                  amountCents: agreement.annualRentCents,
                  productId: leaseId,
                  quantity: 0,
                  unit: 'flex',
                },
              ],
              programsState: {
                applications: [...(state.programsState?.applications ?? [])],
                funds: {
                  ...(state.programsState?.funds ?? {}),
                  [`cropshare_${id}_cycle`]: cycle,
                  [`cropshare_${id}_flexPct`]: flexPct,
                  ...(hasTrigger
                    ? {
                        [`cropshare_${id}_revenueCents`]: rawRevenue,
                        [`cropshare_${id}_triggerCents`]: rawTrigger,
                        [`cropshare_${id}_bonusSharePct`]: bonusSharePct,
                      }
                    : {}),
                },
              },
            },
            code: 'OK',
            data: {
              scheduledId: id,
              leaseId,
              structure,
              landlordCents,
            },
          };
        }
        const bushels = numberArg(
          input,
          'bushels',
          numberArg(input, 'quantity', 0),
        );
        const priceCentsPerUnit = numberArg(
          input,
          'priceCentsPerUnit',
          numberArg(input, 'price', 0),
        );
        const landlordSharePct = numberArg(input, 'landlordSharePct', 0.5);
        const inputCostCents = Math.round(
          numberArg(input, 'inputCostCents', 0),
        );
        if (
          !Number.isFinite(bushels) ||
          bushels <= 0 ||
          !Number.isSafeInteger(priceCentsPerUnit) ||
          priceCentsPerUnit <= 0 ||
          !(landlordSharePct > 0 && landlordSharePct < 1) ||
          !Number.isSafeInteger(inputCostCents) ||
          inputCostCents < 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { bushels, priceCentsPerUnit, landlordSharePct },
          };
        }
        const revenueCents = Math.round(bushels * priceCentsPerUnit);
        const settlement = cropShareSettlement(
          revenueCents,
          landlordSharePct,
          inputCostCents,
        );
        return {
          state: {
            ...state,
            scheduled: [
              ...state.scheduled,
              {
                id,
                dueDay: state.clock.day,
                dueYearIndex: state.clock.yearIndex,
                kind: CROP_SHARE_KIND,
                amountCents: revenueCents,
                productId: leaseId,
                quantity: bushels,
                unit: 'bu',
              },
            ],
            programsState: {
              applications: [...(state.programsState?.applications ?? [])],
              funds: {
                ...(state.programsState?.funds ?? {}),
                [`cropshare_${id}_sharePct`]: landlordSharePct,
                [`cropshare_${id}_inputCents`]: inputCostCents,
              },
            },
          },
          code: 'OK',
          data: {
            scheduledId: id,
            leaseId,
            structure,
            bushels,
            revenueCents,
            landlordCents: settlement.landlordCents,
            tenantCents: settlement.tenantCents,
          },
        };
      },
    },
  },
  {
    order: 29.6,
    tool: {
      name: 'get_lease_status',
      domain: 'leases',
      action: 'get_lease_status',
      phase: '*',
      description:
        'Return the current lease agreements with structure, annual rent, installments, notice/renewal days and the next rent due date.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const requested = stringArgAny(input, 'leaseId', 'lease_id');
        const agreements = (state.leases?.agreements ?? []).filter(
          (agreement) =>
            requested.length === 0 || agreement.leaseId === requested,
        );
        if (requested.length > 0 && agreements.length === 0) {
          return { state, code: 'UNKNOWN_LEASE', data: { leaseId: requested } };
        }
        const applications = state.programsState?.applications ?? [];
        const leases = agreements.map((agreement) => {
          const notice = applications.find((entry) =>
            entry.startsWith(`lease_notice:${agreement.leaseId}:`),
          );
          const upcoming = LEASE_INSTALLMENT_DAYS.map((day, index) => ({
            day,
            amountCents: agreement.installments[index] ?? 0,
            unpaid:
              !agreement.terminated &&
              (agreement.structure ?? 'fixed') !== 'flex' &&
              (agreement.structure ?? 'fixed') !== 'crop_share' &&
              day >= state.clock.day,
          }));
          return {
            ...agreement,
            structure: agreement.structure ?? 'fixed',
            noticeFiledDay:
              notice === undefined ? null : Number(notice.split(':')[2]),
            upcomingRent: upcoming,
          };
        });
        return { state, code: 'OK', data: { leases } };
      },
    },
  },
  {
    order: 29.7,
    tool: {
      name: 'give_lease_notice',
      domain: 'leases',
      action: 'give_lease_notice',
      phase: 'M/A/E',
      description:
        'Give termination notice for a lease on or before its notice day; a timely notice ends the lease at renewal instead of auto-renewing.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const leaseId = stringArgAny(input, 'leaseId', 'lease_id');
        const agreement = (state.leases?.agreements ?? []).find(
          (candidate) => candidate.leaseId === leaseId,
        );
        if (agreement === undefined) {
          return { state, code: 'UNKNOWN_LEASE', data: { leaseId } };
        }
        if (agreement.terminated) {
          return { state, code: 'LEASE_TERMINATED', data: { leaseId } };
        }
        const filedDay = Math.round(
          numberArg(input, 'filedDay', state.clock.day),
        );
        if (!Number.isSafeInteger(filedDay) || filedDay < 1 || filedDay > 365) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'filedDay', filedDay },
          };
        }
        const key = `lease_notice:${leaseId}:${filedDay}`;
        const applications = state.programsState?.applications ?? [];
        const nextApplications = [
          ...applications.filter(
            (entry) => !entry.startsWith(`lease_notice:${leaseId}:`),
          ),
          key,
        ];
        return {
          state: {
            ...state,
            programsState: {
              applications: nextApplications,
              funds: state.programsState?.funds ?? {},
            },
            notices: [
              ...state.notices,
              {
                id: uniqueNoticeId(
                  `LEASE_NOTICE_GIVEN-${leaseId}-${state.clock.yearIndex}`,
                  state.notices,
                ),
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: LEASE_NOTICE_GIVEN_CODE,
                message: `Termination notice filed for lease ${leaseId} on day ${filedDay}`,
              },
            ],
          },
          code: 'OK',
          data: {
            leaseId,
            filedDay,
            noticeDay: agreement.noticeDay,
            timely: filedDay <= agreement.noticeDay,
          },
        };
      },
    },
  },
  {
    order: 29.8,
    tool: {
      name: 'terminate_lease',
      domain: 'leases',
      action: 'terminate_lease',
      phase: 'M/A/E',
      description:
        'Terminate a lease immediately, stopping all future cash-rent installments and scheduled share settlements.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const leaseId = stringArgAny(input, 'leaseId', 'lease_id');
        const agreement = (state.leases?.agreements ?? []).find(
          (candidate) => candidate.leaseId === leaseId,
        );
        if (agreement === undefined) {
          return { state, code: 'UNKNOWN_LEASE', data: { leaseId } };
        }
        if (agreement.terminated) {
          return { state, code: 'LEASE_TERMINATED', data: { leaseId } };
        }
        const agreements = (state.leases?.agreements ?? []).map((candidate) =>
          candidate.leaseId === leaseId
            ? { ...candidate, terminated: true }
            : candidate,
        );
        return {
          state: {
            ...state,
            leases: { agreements },
            scheduled: state.scheduled.filter(
              (item) => item.productId !== leaseId,
            ),
            notices: [
              ...state.notices,
              {
                id: uniqueNoticeId(
                  `LEASE_TERMINATED-${leaseId}-${state.clock.yearIndex}`,
                  state.notices,
                ),
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: 'LEASE_TERMINATED',
                message: `Lease ${leaseId} terminated; future rent stopped`,
              },
            ],
          },
          code: 'OK',
          data: { leaseId, terminated: true },
        };
      },
    },
  },
  {
    order: 30,
    tool: {
      name: 'enroll_crp',
      domain: 'leases',
      action: 'enroll_crp',
      phase: 'M/A/E',
      description:
        'Enroll a parcel in CRP cover; pays a provisional annual rental and blocks cash-crop planting while enrolled. A leased parcel needs an active leaseId.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const parcelId = stringArgAny(input, 'parcelId', 'parcel_id');
        const held = state.land.parcels.find(
          (candidate) => candidate.parcelId === parcelId,
        );
        const leaseId = stringArgAny(input, 'leaseId', 'lease_id');
        const signedLease = (state.leases?.agreements ?? []).find(
          (candidate) =>
            candidate.leaseId === leaseId &&
            candidate.parcelId === parcelId &&
            !candidate.terminated,
        );
        const eligible =
          held !== undefined &&
          (held.tenure === 'owned' ||
            (held.tenure === 'leased' && signedLease !== undefined));
        if (!eligible) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              parcelId,
              reason:
                'CRP enrollment requires an owned parcel or a leased parcel with an active leaseId',
            },
          };
        }
        const key = `crp:${parcelId}`;
        const applications = state.programsState?.applications ?? [];
        if (applications.includes(key)) {
          return {
            state,
            code: 'ALREADY_ENROLLED',
            data: { parcelId },
          };
        }
        const stackable = applications.filter(
          (entry) =>
            !NON_PROGRAM_APPLICATION_PREFIXES.some((prefix) =>
              entry.startsWith(prefix),
            ) && !entry.startsWith('crp:'),
        );
        const conflicting = stackable.find((entry) =>
          programStackingConflict(entry, key),
        );
        if (
          conflicting !== undefined ||
          !programStackingAllowed([...stackable, key])
        ) {
          return {
            state,
            code: 'PROGRAM_CONFLICT',
            data: { parcelId, programId: key, conflictsWith: conflicting },
          };
        }
        return {
          state: {
            ...state,
            programsState: {
              applications: [...applications, key],
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            parcelId,
            annualPaymentCents: (held?.acres ?? 0) * CRP_PAYMENT_CENTS_PER_ACRE,
          },
        };
      },
    },
  },
  {
    order: 31,
    tool: {
      name: 'unenroll_crp',
      domain: 'leases',
      action: 'unenroll_crp',
      phase: 'M/A/E',
      description: 'Remove a parcel from CRP cover enrollment.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const parcelId = stringArgAny(input, 'parcelId', 'parcel_id');
        const key = `crp:${parcelId}`;
        const applications = state.programsState?.applications ?? [];
        if (!applications.includes(key)) {
          return {
            state,
            code: 'NOT_ENROLLED',
            data: { parcelId },
          };
        }
        return {
          state: {
            ...state,
            programsState: {
              applications: applications.filter(
                (candidate) => candidate !== key,
              ),
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: { parcelId },
        };
      },
    },
  },
];

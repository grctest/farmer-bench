/** Specialty-contract settlement market tools (split from markets.ts). */

import type { VarietyCatalog } from '../../catalog/schemas.ts';
import { varietiesForCropFromCatalog } from '../../catalog/varieties.ts';
import {
  buyerStandingBlock,
  recordBuyerSale,
} from '../../engine/buyer-standing.ts';
import {
  type CertificationDefinition,
  resolveCertificationSale,
} from '../../engine/certifications.ts';
import { recordViolation } from '../../engine/compliance.ts';
import {
  grainWeightLbPerBushel,
  isGrainWeightLot,
  MALTING_DON_REJECT_RISK_PCT,
  MALTING_PROTEIN_BAND_PCT,
  maltingClaimForLot,
  potatoOutletGradeDecision,
} from '../../engine/crop-quality.ts';
import {
  clampStanding,
  deliveryWindowStandingDelta,
} from '../../engine/direct-channels.ts';
import { byproductSaleGate } from '../../engine/diversified-enterprises.ts';
import {
  effectiveGradeForLot,
  settlementGradeForLot,
} from '../../engine/drying.ts';
import { assertLotSaleable, deliveryDaysLate } from '../../engine/elevator.ts';
import {
  FLOWER_GRADES,
  FLOWER_SALE_UNIT,
  isFlowerCropId,
  isFlowerLot,
} from '../../engine/flower-contract.ts';
import { flowerDemandHeadroom } from '../../engine/flower-enterprise.ts';
import {
  isFlowerGrade,
  persistedFlowerSaleGrade,
} from '../../engine/flower-quality.ts';
import {
  eggLotContaminationShare,
  traceabilityLotId,
} from '../../engine/food-safety.ts';
import { flowerLotCoolingGate } from '../../engine/infrastructure-assets.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import { isLotQuarantined } from '../../engine/livestock-depth.ts';
import {
  CONTRACT_FALLBACK_FACTOR,
  contractFallbackPriceCents,
  cropShareReservedQuantity,
  haulReservedQuantity,
  lotQualityPricingInputs,
  MALTING_FEED_DISCOUNT_CENTS_PER_BU,
  MALTING_PREMIUM_CENTS_PER_BU,
  maltingBarleyPriceAdjustment,
  settledLotPriceCents,
  UNIT_MISMATCH_CODE,
  withSaleRefusalPersisted,
} from '../../engine/market-sale-paths.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
} from '../../engine/markets.ts';
import {
  conditionSeedLot,
  seedLotExitGate,
  seedSalePriceCentsPerUnit,
} from '../../engine/seed-production.ts';
import {
  clampSpecialtyDiscountCents,
  contaminationDowngrade,
  DEFAULT_SPECIALTY_DELIVERY_DAY,
  FLORIST_PROGRAMME_ID,
  failedLotPriceCents,
  foodGradeOatsSpecFailure,
  honeyOversupplyDiscountForSale,
  IP_ISOLATION_REQUIRED_M,
  identityPreservedSettlementCents,
  isFloristProgramme,
  isolationGeometryCeilingM,
  MAX_IP_PREMIUM_CENTS_PER_BU,
  maltingBarleySettlementCents,
  OFF_TYPE_TOLERANCE_PCT,
  plantingBlocked,
  type SignedSpecialtyContract,
  SPECIALTY_DELIVERY_WINDOW_GRACE_DAYS,
  SPECIALTY_PROGRAMME_TERMS,
  type SpecialtyContractsState,
  type SpecialtyDeadline,
  type SpecialtyIdentityRecord,
  signedSpecialtyContractsFor,
  specialtyContractDeadlines,
  specialtyGateEnablingTool,
  specialtyGateEnablingTools,
  specialtyIdentityFailures,
  specialtyIdentityGates,
  specialtyProgrammeAcceptsCrop,
  specialtyProgrammeDeliverySlots,
  specialtyProgrammePremiumCentsPerBu,
  specialtyProgrammeRecurring,
  specialtyProgrammeTerms,
  specialtyProgrammeUnit,
  specialtyShortfallCents,
  stewardshipAudit,
} from '../../engine/specialty-contracts.ts';
import {
  deriveIdentityRecord,
  seedChainForLot,
} from '../../engine/specialty-identity.ts';
import type { InventoryLotState } from '../../engine/state/storage-state.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { consumeInventoryQuantity } from '../../engine/storage-logistics.ts';
import {
  effectiveShelfLifeDays,
  finishedGoodSaleGate,
  finishedGoodSaleRefusal,
  gradedLotPriceCentsPerUnit,
  isGradedLotId,
} from '../../engine/value-added-processing.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';
import { lotSettlementGuard } from '../settlement-guard.ts';
import { certificationDefinitionsFor } from './certification.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

const MAX_SIGNED_SPECIALTY_CONTRACTS = 12;

// Re-export the engine-owned deadline projection for callers that read the
// specialty tool surface directly. The implementation lives beside the
// contract seam so the observation deadline wall and this readout cannot drift.
export { type SpecialtyDeadline, specialtyContractDeadlines };

/** Returns the signed-contract seam, or undefined when absent. */
function signedContractsFor(
  state: FarmState,
): SpecialtyContractsState | undefined {
  return signedSpecialtyContractsFor(state);
}

/** Replaces the signed-contract seam while preserving every other seam. */
function withSignedContracts(
  state: FarmState,
  contracts: SpecialtyContractsState,
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      signedSpecialtyContracts: contracts,
    },
  };
}

function knownProgramme(label: string | null | undefined): string | null {
  if (typeof label !== 'string' || label.length === 0) return null;
  return SPECIALTY_PROGRAMME_TERMS.some((entry) => entry.programmeId === label)
    ? label
    : null;
}

/** Catalog variety ids for the lot's crop, when the catalog is available. */
function catalogVarietyIdsForLot(
  catalog: VarietyCatalog | undefined,
  lot: { readonly productId: string },
): readonly string[] | undefined {
  if (catalog === undefined) return undefined;
  const ids = varietiesForCropFromCatalog(catalog, lot.productId).map(
    (variety) => variety.id,
  );
  return ids.length > 0 ? ids : undefined;
}

function programmeTermsPayload(programmeId: string): Record<string, unknown> {
  const terms = specialtyProgrammeTerms(programmeId);
  return {
    ...terms,
    premiumCentsPerUnit: terms.premiumCentsPerBu,
    premiumUnit: terms.unit ?? 'bu',
    ...(programmeId === 'malting_barley'
      ? {
          feedDiscountCentsPerBu: MALTING_FEED_DISCOUNT_CENTS_PER_BU,
          feedFallbackPriceFormula:
            'failed malting spec pays the grade-adjusted market quote minus the published feed discount (40 c/bu)',
          specBand: {
            proteinPct: [
              MALTING_PROTEIN_BAND_PCT.min,
              MALTING_PROTEIN_BAND_PCT.max,
            ],
            moisturePct: [0, 13.5],
            germinationPct: [95, 100],
          },
        }
      : {}),
  };
}

function withLotIdentity(
  state: FarmState,
  lotId: string,
  patch: SpecialtyIdentityRecord,
): FarmState {
  let found = false;
  const inventory = state.inventory.map((lot) => {
    if (lot.id !== lotId) return lot;
    found = true;
    return {
      ...lot,
      specialtyIdentity: { ...(lot.specialtyIdentity ?? {}), ...patch },
    };
  });
  return found ? { ...state, inventory } : state;
}

function withFieldIdentity(
  state: FarmState,
  fieldId: string,
  patch: SpecialtyIdentityRecord,
): FarmState {
  let found = false;
  const fields = state.fields.map((field) => {
    if (field.id !== fieldId) return field;
    found = true;
    return {
      ...field,
      specialtyIdentity: { ...(field.specialtyIdentity ?? {}), ...patch },
    };
  });
  return found ? { ...state, fields } : state;
}

function postLicenceFine(
  state: FarmState,
  fineCents: number,
  memo: string,
  onceKey?: string,
): FarmState {
  if (!Number.isFinite(fineCents) || fineCents <= 0) return state;
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    memo,
    [
      { accountId: 'losses', direction: 'debit', amountCents: fineCents },
      { accountId: 'cash', direction: 'credit', amountCents: fineCents },
    ],
    onceKey,
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function gateRemediationData(
  identityFailures: readonly string[],
): Record<string, unknown> {
  if (identityFailures.length === 0) return {};
  const enablingTools = specialtyGateEnablingTools(identityFailures);
  const enablingTool = specialtyGateEnablingTool(identityFailures);
  return {
    identityFailures,
    enablingTools,
    ...(enablingTool === null ? {} : { enablingTool }),
  };
}

// @lat: [[tool-catalog#Tool catalog#Markets and logistics]]
/** Shared specialty market tool entries constant used across markets specialty calculations. */
export const specialtyMarketToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 31.5,
    tool: {
      name: 'sign_specialty_contract',
      domain: 'markets',
      action: 'sign_specialty_contract',
      phase: 'M/A/E',
      description:
        'Sign a published specialty programme into a real contract record carrying premium terms, obligations and required documents. File each document with file_specialty_document before settling against the contract id.',
      inputSchema: schemaWithExtraArgs('sign_specialty_contract', 'markets', {
        buyer: {
          type: 'string',
          description:
            'Named counterparty (florist/buyer) the contract is with; standing is checked at settlement.',
        },
        buyerId: { type: 'string' },
        quantity: {
          type: 'integer',
          minimum: 1,
          description: 'Committed quantity in the programme unit.',
        },
        deliveryYearIndex: { type: 'integer', minimum: 0 },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const callerProgrammeId = stringArgAny(
          input,
          'programmeId',
          'programme',
          'program',
        );
        const stateProgrammeId =
          state.inventory.find(
            (lot) => lot.specialtyIdentity?.programmeId !== undefined,
          )?.specialtyIdentity?.programmeId ??
          state.fields.find(
            (field) => field.specialtyIdentity?.programmeId !== undefined,
          )?.specialtyIdentity?.programmeId;
        const programmeId =
          knownProgramme(callerProgrammeId) ??
          knownProgramme(stateProgrammeId) ??
          null;
        if (programmeId === null) {
          return {
            state,
            code: 'UNKNOWN_PROGRAMME',
            data: {
              programmeId: callerProgrammeId,
              ...(callerProgrammeId.length > 0
                ? {
                    rejectedProgrammeId: callerProgrammeId,
                    ignoredArgs: ['programmeId'],
                  }
                : {}),
              enablingTool: 'get_specialty_terms',
            },
          };
        }
        const terms = specialtyProgrammeTerms(programmeId);
        const rawSlot = stringArgAny(input, 'deliverySlot', 'slot');
        if (rawSlot.length > 0 && !/^[A-Za-z0-9_-]{1,32}$/.test(rawSlot)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: 'deliverySlot must be 1-32 letters, digits, _ or -',
              deliverySlot: rawSlot,
            },
          };
        }
        // A recurring florist buyer only receives its published slots; an
        // arbitrary caller slot cannot create a delivery obligation, and a
        // scheduled programme cannot be signed without booking one.
        const publishedSlots = specialtyProgrammeDeliverySlots(programmeId);
        if (publishedSlots.length > 0 && rawSlot.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: 'a published deliverySlot is required for this programme',
              acceptedSlots: [...publishedSlots],
              enablingTool: 'get_specialty_terms',
            },
          };
        }
        if (
          publishedSlots.length > 0 &&
          rawSlot.length > 0 &&
          !publishedSlots.includes(rawSlot)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: 'deliverySlot is not published for this programme',
              deliverySlot: rawSlot,
              acceptedSlots: [...publishedSlots],
              enablingTool: 'get_specialty_terms',
            },
          };
        }
        const committedQuantity = numberArg(input, 'quantity', 0);
        const requestedDay = numberArg(input, 'deliveryDay', NaN);
        if (
          !Number.isNaN(requestedDay) &&
          (!Number.isSafeInteger(requestedDay) ||
            requestedDay < 1 ||
            requestedDay > 365)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: 'deliveryDay must be a day in 1..365',
              requestedDay,
            },
          };
        }
        const publishedDeliveryDay =
          terms.deliveryDay ?? DEFAULT_SPECIALTY_DELIVERY_DAY;
        if (
          Number.isSafeInteger(requestedDay) &&
          requestedDay < publishedDeliveryDay
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason:
                'deliveryDay cannot be earlier than the published programme delivery day',
              requestedDay,
              publishedDeliveryDay,
              enablingTool: 'get_specialty_terms',
            },
          };
        }
        const deliveryDay = Number.isSafeInteger(requestedDay)
          ? requestedDay
          : publishedDeliveryDay;
        const requestedYearIndex = numberArg(input, 'deliveryYearIndex', NaN);
        const deliveryYearIndex =
          Number.isSafeInteger(requestedYearIndex) &&
          requestedYearIndex >= state.clock.yearIndex
            ? requestedYearIndex
            : deliveryDay >= state.clock.day
              ? state.clock.yearIndex
              : state.clock.yearIndex + 1;
        const contractBuyer = stringArgAny(
          input,
          'buyer',
          'buyerId',
          'counterparty',
        );
        const prior = signedContractsFor(state)?.contracts ?? [];
        // A fulfilled or missed contract no longer holds the programme: a
        // recurring standing order signs a successor for the next cadence.
        const existing = prior.find(
          (candidate) =>
            candidate.programmeId === programmeId &&
            candidate.status === 'signed',
        );
        if (existing !== undefined) {
          return {
            state,
            code: 'OK',
            data: {
              ...terms,
              premiumCentsPerUnit: terms.premiumCentsPerBu,
              premiumUnit: terms.unit ?? 'bu',
              contractId: existing.id,
              deliveryDay: existing.deliveryDay ?? terms.deliveryDay,
              premiumCentsPerBu:
                existing.premiumCentsPerBu ?? terms.premiumCentsPerBu,
              ...(existing.committedQuantity === undefined
                ? {}
                : { committedQuantity: existing.committedQuantity }),
              alreadySigned: true,
            },
          };
        }
        const activeContracts = prior.filter(
          (candidate) => candidate.status === 'signed',
        ).length;
        if (activeContracts >= MAX_SIGNED_SPECIALTY_CONTRACTS) {
          return {
            state,
            code: 'RECORD_CAP_EXCEEDED',
            data: { programmeId },
          };
        }
        const contract: SignedSpecialtyContract = {
          id: `SPEC-${state.clock.yearIndex}-${state.clock.day}-${programmeId}-${prior.length + 1}`,
          programmeId,
          status: 'signed',
          signedYearIndex: state.clock.yearIndex,
          signedDay: state.clock.day,
          deliverySlot: rawSlot.length > 0 ? rawSlot : null,
          priceBasis:
            typeof input['priceBasis'] === 'string' &&
            input['priceBasis'].length > 0
              ? (input['priceBasis'] as string)
              : null,
          deliveryDay,
          deliveryYearIndex,
          tolerancePct: OFF_TYPE_TOLERANCE_PCT,
          premiumCentsPerBu: Math.min(
            MAX_IP_PREMIUM_CENTS_PER_BU,
            specialtyProgrammePremiumCentsPerBu(programmeId),
          ),
          documents: [],
          settledLotIds: [],
          unit: isFloristProgramme(programmeId)
            ? FLOWER_SALE_UNIT
            : specialtyProgrammeUnit(programmeId),
          ...(Number.isFinite(committedQuantity) && committedQuantity > 0
            ? { committedQuantity, deliveredQuantity: 0 }
            : {}),
          ...(contractBuyer.length > 0 ? { buyer: contractBuyer } : {}),
          recurring: specialtyProgrammeRecurring(programmeId),
        };
        const scheduledId = `SPEC-DELIVERY-${contract.id}`;
        const withoutLegacyRow = state.scheduled.some(
          (item) => item.id === scheduledId,
        )
          ? {
              ...state,
              scheduled: state.scheduled.filter(
                (item) => item.id !== scheduledId,
              ),
            }
          : state;
        return {
          state: withSignedContracts(withoutLegacyRow, {
            contracts: [...prior, contract],
          }),
          code: 'OK',
          data: {
            ...terms,
            premiumCentsPerUnit: terms.premiumCentsPerBu,
            premiumUnit: terms.unit ?? 'bu',
            contractId: contract.id,
            deliveryDay: contract.deliveryDay,
            premiumCentsPerBu: contract.premiumCentsPerBu,
            ...(contract.committedQuantity === undefined
              ? {}
              : { committedQuantity: contract.committedQuantity }),
            ...(callerProgrammeId.length > 0 &&
            callerProgrammeId !== programmeId
              ? {
                  rejectedProgrammeId: callerProgrammeId,
                  ignoredArgs: ['programmeId'],
                }
              : {}),
          },
        };
      },
    },
  },
  {
    order: 31.55,
    tool: {
      name: 'cancel_specialty_contract',
      domain: 'markets',
      action: 'cancel_specialty_contract',
      phase: 'M/A/E',
      description:
        'Cancel a signed specialty contract so it can no longer settle and its delivery deadline is withdrawn. Idempotent; no cash moves.',
      inputSchema: schemaWithExtraArgs('cancel_specialty_contract', 'markets', {
        contractId: { type: 'string' },
        contract_id: { type: 'string' },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const contractId = stringArgAny(input, 'contractId', 'contract_id');
        const prior = signedContractsFor(state)?.contracts ?? [];
        const index = prior.findIndex(
          (candidate) => candidate.id === contractId,
        );
        const contract = prior[index];
        if (contract === undefined) {
          return {
            state,
            code: 'UNKNOWN_CONTRACT',
            data: { contractId, enablingTool: 'sign_specialty_contract' },
          };
        }
        if (contract.status === 'cancelled') {
          return {
            state,
            code: 'OK',
            data: {
              contractId,
              programmeId: contract.programmeId,
              status: 'cancelled',
              alreadyCancelled: true,
            },
          };
        }
        const contracts = [...prior];
        contracts[index] = { ...contract, status: 'cancelled' as const };
        const legacyId = `SPEC-DELIVERY-${contract.id}`;
        const scheduled = state.scheduled.filter(
          (item) => item.id !== legacyId,
        );
        const nextState =
          scheduled.length === state.scheduled.length
            ? withSignedContracts(state, { contracts })
            : withSignedContracts({ ...state, scheduled }, { contracts });
        return {
          state: nextState,
          code: 'OK',
          data: {
            contractId,
            programmeId: contract.programmeId,
            status: 'cancelled',
          },
        };
      },
    },
  },
  {
    order: 31.6,
    tool: {
      name: 'file_specialty_document',
      domain: 'markets',
      action: 'file_specialty_document',
      phase: 'M/A/E',
      description:
        'File one required paperwork row against a signed specialty contract. The document must appear in that programme’s published document list; duplicates are idempotent.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const contractId = stringArgAny(input, 'contractId', 'contract_id');
        const document = stringArgAny(input, 'document', 'doc', 'documentId');
        const prior = signedContractsFor(state)?.contracts ?? [];
        const index = prior.findIndex(
          (candidate) => candidate.id === contractId,
        );
        const contract = prior[index];
        if (contract === undefined) {
          return {
            state,
            code: 'UNKNOWN_CONTRACT',
            data: { contractId, enablingTool: 'sign_specialty_contract' },
          };
        }
        const terms = specialtyProgrammeTerms(contract.programmeId);
        if (!terms.documents.includes(document)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              contractId,
              document,
              accepted: [...terms.documents],
              enablingTool: 'get_specialty_terms',
            },
          };
        }
        // The delivery-slot document is not self-certifying: it can only be
        // filed against a contract that actually booked a published slot.
        if (document === 'delivery_slot' && contract.deliverySlot === null) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              contractId,
              document,
              reason:
                'delivery_slot paperwork requires a booked contract delivery slot',
              acceptedSlots: [
                ...specialtyProgrammeDeliverySlots(contract.programmeId),
              ],
              enablingTool: 'sign_specialty_contract',
            },
          };
        }
        if (contract.documents.includes(document)) {
          return {
            state,
            code: 'OK',
            data: { contractId, document, filed: false },
          };
        }
        const contracts = [...prior];
        contracts[index] = {
          ...contract,
          documents: [...contract.documents, document],
        };
        return {
          state: withSignedContracts(state, { contracts }),
          code: 'OK',
          data: {
            contractId,
            document,
            filed: true,
            remaining: terms.documents.filter(
              (row) => !contract.documents.includes(row) && row !== document,
            ),
          },
        };
      },
    },
  },
  {
    order: 31.7,
    tool: {
      name: 'sample_lot',
      domain: 'markets',
      action: 'sample_lot',
      phase: 'M/A/E',
      description:
        'Draw a state-derived identity sample for an inventory lot, persisting approved SKU, isolation, cleanout, off-type, refuge and stewardship audit evidence on the lot and field so settlement cannot be gated by caller booleans.',
      inputSchema: schemaWithExtraArgs('sample_lot', 'markets', {
        contractKind: { type: 'string' },
        contract_kind: { type: 'string' },
        contractId: { type: 'string' },
        contract_id: { type: 'string' },
        lotId: { type: 'string' },
        lot_id: { type: 'string' },
        programmeId: { type: 'string' },
        programme_id: { type: 'string' },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        if (lotId.length === 0) {
          return {
            state,
            code: 'UNKNOWN_LOT',
            data: { reason: 'sample_lot requires a lotId' },
          };
        }
        const lot = state.inventory.find((candidate) => candidate.id === lotId);
        if (lot === undefined) {
          return { state, code: 'UNKNOWN_LOT', data: { lotId } };
        }
        const contractId = stringArgAny(input, 'contractId', 'contract_id');
        const contract =
          contractId.length === 0
            ? undefined
            : signedContractsFor(state)?.contracts.find(
                (candidate) => candidate.id === contractId,
              );
        if (contractId.length > 0 && contract?.status !== 'signed') {
          return {
            state,
            code: 'UNKNOWN_CONTRACT',
            data: {
              contractId,
              enablingTool: 'sign_specialty_contract',
            },
          };
        }
        const rawProgramme =
          typeof input['programmeId'] === 'string'
            ? input['programmeId']
            : typeof input['contractKind'] === 'string'
              ? input['contractKind']
              : null;
        const explicitProgramme =
          rawProgramme === null ? null : knownProgramme(rawProgramme);
        if (rawProgramme !== null && explicitProgramme === null) {
          return {
            state,
            code: 'UNKNOWN_PROGRAMME',
            data: {
              lotId,
              programmeId: rawProgramme,
              enablingTool: 'get_specialty_terms',
            },
          };
        }
        if (
          contract !== undefined &&
          explicitProgramme !== null &&
          explicitProgramme !== contract.programmeId
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId,
              contractId,
              programmeId: explicitProgramme,
              contractProgrammeId: contract.programmeId,
              reason: 'programmeId does not match the signed contract',
            },
          };
        }
        if (explicitProgramme !== null && contract === undefined) {
          const signedForProgramme = (
            signedContractsFor(state)?.contracts ?? []
          ).some(
            (candidate) =>
              candidate.status === 'signed' &&
              candidate.programmeId === explicitProgramme,
          );
          if (!signedForProgramme) {
            return {
              state,
              code: 'SPECIALTY_PROGRAMME_REQUIRED',
              data: {
                lotId,
                programmeId: explicitProgramme,
                reason:
                  'sample_lot requires a signed specialty contract for the programme',
                enablingTool: 'sign_specialty_contract',
              },
            };
          }
        }
        const flowerLot =
          isFlowerLot(lot) ||
          lot.productId === 'processed_bouquet' ||
          lot.productId === 'processed_wreath' ||
          lot.productId === 'processed_dried_flowers';
        const programmeId =
          contract?.programmeId ??
          explicitProgramme ??
          (rawProgramme === null && flowerLot ? FLORIST_PROGRAMME_ID : null);
        if (programmeId === null) {
          return {
            state,
            code: 'UNKNOWN_PROGRAMME',
            data: {
              lotId,
              enablingTool: 'get_specialty_terms',
            },
          };
        }
        const allowedVarietyIds = catalogVarietyIdsForLot(
          context?.catalog?.varieties,
          lot,
        );
        const oilPct = numberArg(input, 'oilPct', Number.NaN);
        const ffaPct = numberArg(input, 'ffaPct', Number.NaN);
        if (
          (Number.isFinite(oilPct) && (oilPct < 0 || oilPct > 100)) ||
          (Number.isFinite(ffaPct) && (ffaPct < 0 || ffaPct > 100))
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId,
              oilPct: Number.isFinite(oilPct) ? oilPct : null,
              ffaPct: Number.isFinite(ffaPct) ? ffaPct : null,
              reason: 'oilPct and ffaPct must be percentages between 0 and 100',
            },
          };
        }
        const identity = {
          ...deriveIdentityRecord(state, lot, programmeId, {
            ...(allowedVarietyIds === undefined ? {} : { allowedVarietyIds }),
          }),
          ...(Number.isFinite(oilPct) ? { oilPct } : {}),
          ...(Number.isFinite(ffaPct) ? { ffaPct } : {}),
        };
        const gates = specialtyIdentityGates(programmeId, identity, {
          ...(allowedVarietyIds === undefined ? {} : { allowedVarietyIds }),
        });
        const chain = seedChainForLot(state, lot);
        let next = withLotIdentity(state, lotId, identity);
        if (chain.fieldId !== undefined) {
          next = withFieldIdentity(next, chain.fieldId, identity);
        }
        const flowerQuality = lot.storageQuality?.flowerQuality;
        return {
          state: next,
          code: 'OK',
          data: {
            lotId,
            programmeId,
            identity,
            gates,
            failed: specialtyIdentityFailures(gates),
            traceabilityLotId: traceabilityLotId(lot),
            ...(flowerQuality === undefined
              ? {}
              : { flowerQuality: { ...flowerQuality } }),
          },
        };
      },
    },
  },
  {
    order: 31.8,
    tool: {
      name: 'record_isolation',
      domain: 'markets',
      action: 'record_isolation',
      phase: 'M/A/E',
      description:
        'Record a measured isolation distance for an IP field (or lot) with its neighbouring crop. Absence stays failing closed: the identity gate rejects a programme lot with no recorded distance.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        const distanceM = numberArg(
          input,
          'distanceM',
          numberArg(input, 'distance', NaN),
        );
        const neighbouringCrop = stringArgAny(
          input,
          'neighbouringCrop',
          'neighborCrop',
        );
        if (
          !Number.isFinite(distanceM) ||
          distanceM < 0 ||
          (fieldId.length === 0 && lotId.length === 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason:
                'record_isolation requires a finite non-negative distanceM and a fieldId or lotId',
              fieldId,
              lotId,
              distanceM,
            },
          };
        }
        const withDistance: SpecialtyIdentityRecord = {
          isolationDistanceM: distanceM,
          isolationRequiredM: IP_ISOLATION_REQUIRED_M,
          isolationEvidence: 'operator_survey',
          isolationSurveyedYearIndex: state.clock.yearIndex,
          isolationSurveyedDay: state.clock.day,
          ...(neighbouringCrop.length > 0 ? { neighbouringCrop } : {}),
        };
        const field =
          fieldId.length > 0
            ? state.fields.find((candidate) => candidate.id === fieldId)
            : undefined;
        if (fieldId.length > 0 && field === undefined) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: { fieldId },
          };
        }
        const lot =
          lotId.length > 0
            ? state.inventory.find((candidate) => candidate.id === lotId)
            : undefined;
        if (lotId.length > 0 && lot === undefined) {
          return {
            state,
            code: 'UNKNOWN_LOT',
            data: { lotId },
          };
        }
        let anchorFieldId: string | undefined =
          field?.id ??
          (lot === undefined
            ? undefined
            : (lot as InventoryLotState & { readonly fieldId?: string })
                .fieldId);
        if (anchorFieldId === undefined && lot !== undefined) {
          anchorFieldId = state.workOrders.find(
            (order) =>
              order.effectData?.kind === 'harvest_crop' &&
              `L-${order.id}` === lot.id,
          )?.fieldId;
        }
        const anchorField =
          anchorFieldId === undefined
            ? undefined
            : state.fields.find((candidate) => candidate.id === anchorFieldId);
        if (anchorField === undefined) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              fieldId: fieldId || null,
              lotId: lotId || null,
              reason:
                'an isolation survey must bind to a field in state, not a caller label',
            },
          };
        }
        const geometryCeilingM = isolationGeometryCeilingM(anchorField);
        if (distanceM > geometryCeilingM) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: 'isolation distance exceeds the surveyed field geometry',
              fieldId: anchorField.id,
              distanceM,
              maxDistanceM: geometryCeilingM,
            },
          };
        }
        let next = state;
        if (field !== undefined) {
          next = withFieldIdentity(next, field.id, withDistance);
        }
        if (lot !== undefined) {
          next = withLotIdentity(next, lot.id, withDistance);
        }
        const met = distanceM >= IP_ISOLATION_REQUIRED_M;
        const remediation = met
          ? {}
          : specialtyGateEnablingTools(['isolation']);
        return {
          state: next,
          code: 'OK',
          data: {
            fieldId: fieldId || null,
            lotId: lotId || null,
            ...withDistance,
            isolationMet: met,
            evidenceKind: 'operator_survey',
            maxDistanceM: geometryCeilingM,
            ...(met
              ? {}
              : {
                  enablingTool: remediation['isolation'],
                  enablingTools: remediation,
                }),
          },
        };
      },
    },
  },
  {
    order: 32,
    tool: {
      name: 'get_specialty_terms',
      domain: 'markets',
      action: 'get_specialty_terms',
      phase: '*',
      description:
        'Read the full contract-doc text (paperwork, premium, obligations, traps) for a premium programme, or all programmes when no id is given.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: { type: 'string' },
          programmeId: { type: 'string' },
          programme_id: { type: 'string' },
          programme: { type: 'string' },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const programmeId =
          typeof input['programmeId'] === 'string' &&
          input['programmeId'].length > 0
            ? input['programmeId']
            : typeof input['programme'] === 'string' &&
                input['programme'].length > 0
              ? (input['programme'] as string)
              : null;
        if (programmeId === null) {
          return {
            state,
            code: 'OK',
            data: {
              programmes: SPECIALTY_PROGRAMME_TERMS.map(
                (entry) => entry.programmeId,
              ),
              programmeSummaries: SPECIALTY_PROGRAMME_TERMS.map((entry) => ({
                programmeId: entry.programmeId,
                name: entry.name,
                premiumCentsPerBu: entry.premiumCentsPerBu,
                premiumCentsPerUnit: entry.premiumCentsPerBu,
                premiumUnit: entry.unit ?? 'bu',
                deliveryDay: entry.deliveryDay,
                documents: [...entry.documents],
                ...(entry.programmeId === 'malting_barley'
                  ? {
                      feedDiscountCentsPerBu:
                        MALTING_FEED_DISCOUNT_CENTS_PER_BU,
                    }
                  : {}),
              })),
            },
          };
        }
        try {
          return {
            state,
            code: 'OK',
            data: programmeTermsPayload(programmeId),
          };
        } catch {
          return {
            state,
            code: 'UNKNOWN_PROGRAMME',
            data: { programmeId },
          };
        }
      },
    },
  },
  {
    order: 32.5,
    tool: {
      name: 'get_specialty_contract_status',
      domain: 'markets',
      action: 'get_specialty_contract_status',
      phase: '*',
      readOnly: true,
      description:
        'Read signed specialty contract status: delivery year/day and whether the window is open, required documents filed/missing, identity gates and a malting claim preview for a lot. Read-only; no cash or inventory mutation.',
      inputSchema: schemaWithExtraArgs(
        'get_specialty_contract_status',
        'markets',
        {
          contractId: { type: 'string' },
          contract_id: { type: 'string' },
          programmeId: { type: 'string' },
          programme_id: { type: 'string' },
          lotId: { type: 'string' },
          lot_id: { type: 'string' },
        },
      ),
      invoke: (state, args) => {
        const input = asRecord(args);
        const contractId = stringArgAny(input, 'contractId', 'contract_id');
        const programmeId = stringArgAny(input, 'programmeId', 'programme_id');
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        const contracts = signedSpecialtyContractsFor(state)?.contracts ?? [];
        const filtered = contracts.filter(
          (contract) =>
            (contractId.length === 0 || contract.id === contractId) &&
            (programmeId.length === 0 || contract.programmeId === programmeId),
        );
        const lot =
          lotId.length === 0
            ? undefined
            : state.inventory.find((candidate) => candidate.id === lotId);
        const claimPreview =
          lot === undefined
            ? undefined
            : (() => {
                const report = lot.harvestReport;
                if ((lot.proteinPct ?? report?.proteinPct) === undefined) {
                  return {
                    missingSpec: true,
                    specsMet: null,
                    reason:
                      'malting contract requires protein, moisture and germination spec',
                  };
                }
                const claim = maltingClaimForLot({
                  proteinPct: lot.proteinPct ?? report?.proteinPct,
                  moisturePct:
                    typeof lot.moisturePct === 'number'
                      ? lot.moisturePct
                      : null,
                  germinationPct: lot.germinationPct ?? report?.germinationPct,
                  donRiskPct: lot.donRiskPct,
                  fusariumRejected: lot.fusariumRejected,
                  cumulativeQuality: report?.cumulativeDailyQuality,
                });
                return {
                  missingSpec: claim.missingSpec,
                  specsMet: claim.missingSpec ? null : claim.accepted,
                  reason: claim.reason,
                };
              })();
        const rows = filtered.map((contract) => {
          const terms = specialtyProgrammeTerms(contract.programmeId);
          const documentsFiled = terms.documents.filter((document) =>
            contract.documents.includes(document),
          );
          const documentsMissing = terms.documents.filter(
            (document) => !contract.documents.includes(document),
          );
          const deliveryYearIndex =
            contract.deliveryYearIndex ?? state.clock.yearIndex;
          const deliveryDay = contract.deliveryDay ?? terms.deliveryDay ?? null;
          const daysUntilDelivery =
            deliveryDay === null
              ? null
              : (deliveryYearIndex - state.clock.yearIndex) * 365 +
                deliveryDay -
                state.clock.day;
          return {
            contractId: contract.id,
            programmeId: contract.programmeId,
            status: contract.status,
            deliveryDay,
            deliveryYearIndex,
            deliverySlot: contract.deliverySlot,
            ...(contract.buyer === undefined ? {} : { buyer: contract.buyer }),
            daysUntilDelivery,
            deliveryWindowOpen:
              daysUntilDelivery === null ? true : daysUntilDelivery <= 0,
            documentsFiled,
            documentsMissing,
            documentsComplete: documentsMissing.length === 0,
            identityGates:
              lot === undefined
                ? null
                : specialtyIdentityGates(
                    contract.programmeId,
                    deriveIdentityRecord(state, lot, contract.programmeId),
                  ),
            premiumCentsPerBu: Math.min(
              MAX_IP_PREMIUM_CENTS_PER_BU,
              contract.premiumCentsPerBu ?? terms.premiumCentsPerBu,
            ),
            ...(contract.committedQuantity === undefined
              ? {}
              : {
                  committedQuantity: contract.committedQuantity,
                  deliveredQuantity: contract.deliveredQuantity ?? 0,
                  remainingCommitment: Math.max(
                    0,
                    contract.committedQuantity -
                      (contract.deliveredQuantity ?? 0),
                  ),
                }),
            ...(contract.recurring === true ? { recurring: true } : {}),
            ...(contract.recurring === true &&
            contract.status === 'fulfilled' &&
            contract.deliveryDay !== undefined
              ? {
                  nextDueDay: contract.deliveryDay,
                  nextDueYearIndex:
                    (contract.deliveryYearIndex ?? state.clock.yearIndex) + 1,
                }
              : {}),
            settledLotIds: [...contract.settledLotIds],
            enablingTool:
              documentsMissing.length > 0
                ? 'file_specialty_document'
                : daysUntilDelivery !== null && daysUntilDelivery > 0
                  ? 'advance_one_day'
                  : contract.status === 'fulfilled' ||
                      contract.status === 'missed'
                    ? 'sign_specialty_contract'
                    : 'settle_specialty_contract',
          };
        });
        return {
          state,
          code: 'OK',
          data: {
            contractCount: rows.length,
            contracts: rows,
            ...(lot === undefined
              ? {}
              : { lotId, maltingClaimPreview: claimPreview ?? null }),
            ...(rows.length === 0
              ? { enablingTool: 'sign_specialty_contract' }
              : {}),
          },
        };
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
      description:
        'Settle a specialty contract against a real inventory lot (lotId required; quantity capped at the lot and decremented). Prices mark to the engine market; caller price marks are accepted but ignored (see ignoredArgs). The same certification premium gate as spot sales applies to the settled cash.',
      inputSchema: schemaWithExtraArgs('settle_specialty_contract', 'markets', {
        priceCentsPerUnit: { type: 'number' },
        feedPriceCentsPerBu: { type: 'number' },
        maltingPriceCentsPerBu: { type: 'number' },
        // Accepted for compatibility but never authority: the malting branch
        // is selected by a persisted malting contract, not this flag.
        malting: { type: 'boolean' },
        diversion: { type: 'string' },
        reserveSlot: { type: 'boolean' },
        // Identity-claim overrides are typed so a caller's attempt is echoed in
        // ignoredArgs rather than failing schema validation, and are never read.
        passedSpec: { type: 'boolean' },
        ipPremiumCentsPerBu: { type: 'number' },
        cleanoutHoursLogged: { type: 'number' },
        cleanoutHoursRequired: { type: 'number' },
        offTypePct: { type: 'number' },
        isolationDistanceM: { type: 'number' },
        contaminated: { type: 'boolean' },
        variety: { type: 'string' },
        varietyApproved: { type: 'boolean' },
        grade: { type: 'string' },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const lotId = stringArgAny(input, 'lotId', 'lot_id') || undefined;
        const lot =
          lotId === undefined
            ? undefined
            : state.inventory.find((candidate) => candidate.id === lotId);
        const seedChain =
          lot === undefined ? undefined : seedChainForLot(state, lot);
        const savedTraitSeedFromState =
          seedChain?.seedLot?.seedLot?.traitLicensed === false ||
          seedChain?.seedLot?.specialtyIdentity?.stewardshipAuditPassed ===
            false;
        if (
          plantingBlocked(
            input['usedSavedTraitSeed'] === true ||
              input['savedTraitSeed'] === true ||
              savedTraitSeedFromState,
          )
        ) {
          const audit = stewardshipAudit(true);
          let refused = state;
          if (savedTraitSeedFromState && lotId !== undefined) {
            refused = withLotIdentity(refused, lotId, {
              stewardshipAuditPassed: false,
            });
            refused = postLicenceFine(
              refused,
              audit.fineCents,
              `Saved trait seed licence fine ${lotId}`,
              `saved-trait-seed-fine:${
                seedChain?.seedLot?.seedLot?.lotKey ?? lotId
              }`,
            );
          }
          return {
            state: refused,
            code: 'PLANTING_BLOCKED',
            data: {
              reason:
                'saved patented-trait seed is licence-blocked; settlement refused',
              enablingTool: 'order_input',
              settlementCents: 0,
              ...(savedTraitSeedFromState
                ? { fineCents: audit.fineCents, auditCode: audit.code }
                : {}),
            },
          };
        }
        // Processor slot reservation: records priority intent without cash.
        // The settle below consumes one reservation when present; walk-ins
        // settle with a walkIn flag. Slot caps are catalog-driven (Lane A).
        if (input['reserveSlot'] === true) {
          const reserveBuyer =
            typeof input['buyer'] === 'string' && input['buyer'].length > 0
              ? input['buyer']
              : null;
          const reserveSlot =
            typeof input['deliverySlot'] === 'string' &&
            input['deliverySlot'].length > 0
              ? input['deliverySlot']
              : null;
          if (reserveBuyer === null || reserveSlot === null) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                reason: 'slot reservation requires buyer and deliverySlot',
                enablingTool: 'get_specialty_terms',
              },
            };
          }
          return reserveProcessorSlot(state, input, reserveBuyer, reserveSlot);
        }
        // Settlement consumes a real inventory lot: uncapped caller quantities mint
        // cash from nothing. Base price is the engine market price; caller price marks
        // are never used (no OTC path; off-market settlement needs a contract record and published band).
        if (lotId === undefined) {
          return {
            state,
            code: 'UNKNOWN_LOT',
            data: {
              reason: 'specialty settlement requires a lotId',
            },
          };
        }
        if (lot === undefined) {
          return { state, code: 'UNKNOWN_LOT', data: { lotId } };
        }
        const byproductGate = byproductSaleGate(lot.productId);
        if (!byproductGate.sellable) {
          return {
            state,
            code: byproductGate.code,
            data: {
              lotId: lot.id,
              productId: lot.productId,
              reason: byproductGate.reason,
              ...(byproductGate.enablingTool === undefined
                ? {}
                : { enablingTool: byproductGate.enablingTool }),
            },
          };
        }
        const certificationContext = {
          cropId: marketCrop(lot.productId),
          definitions: certificationDefinitionsFor(context),
          seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
        };
        const saleGate = assertLotSaleable(
          lot,
          context?.catalog?.grainHandling,
        );
        // The shared gate also flags ornamental lots; a flower programme
        // settles bunches, so only the later programme-unit gate decides
        // whether that lot is eligible here.
        const ornamentalGate =
          saleGate !== null &&
          'code' in saleGate &&
          typeof saleGate.code === 'string';
        if (saleGate !== null && !(ornamentalGate && isFlowerLot(lot))) {
          const blockCode = ornamentalGate ? saleGate.code : undefined;
          return {
            state,
            code: blockCode ?? 'ELEVATOR_REJECTED',
            data: { lotId: lot.id, ...saleGate },
          };
        }
        const lien = lienSaleGuard(
          state.programsState?.applications ?? [],
          lot.id,
        );
        if (!lien.allowed) {
          return {
            state,
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: {
              lotId: lot.id,
              reason: lien.reason,
              enablingTools: ['pay_off_lien', 'release_lien'],
            },
          };
        }
        // Secondary-outlet parity: byproduct, moisture and lien are checked
        // above; the shared guard adds the graded-lot withdrawal/expiry hold
        // so a held lot cannot settle through a specialty contract.
        const settlementBlock = lotSettlementGuard({
          state,
          lots: [lot],
          foodSafety: false,
          graded: true,
          byproduct: false,
          lien: false,
          consent: true,
          denyDowngraded: true,
        });
        if (settlementBlock !== null) {
          return {
            state,
            code: settlementBlock.code,
            data: {
              lotId: lot.id,
              productId: lot.productId,
              ...settlementBlock,
            },
          };
        }
        // The persisted food-safety quarantine hold is a lot fact every outlet
        // honours: the shared guard's food-safety arm is disabled on the grain
        // sale paths (the feed-assay arm is a feed-lot gate), so the quarantine
        // hold is applied here directly rather than skipped by this outlet.
        if (isLotQuarantined(lot)) {
          return {
            state,
            code: 'LOT_QUARANTINED',
            data: {
              lotId: lot.id,
              productId: lot.productId,
              assay: 'contaminated',
            },
          };
        }
        if (lot.productId.startsWith('processed_')) {
          const block = finishedGoodSaleGate(state, lot, state.clock);
          if (block !== null) {
            const refusal = finishedGoodSaleRefusal(block, lot.id);
            return {
              state,
              code: refusal?.code ?? block,
              data: {
                lotId,
                sourceLotId:
                  state.extendedSystems?.valueAdded?.batches.find(
                    (batch) => batch.outputLotId === lot.id,
                  )?.sourceLotId ?? null,
                reason:
                  refusal?.reason ??
                  `finished-good sale blocked: ${block.toLowerCase().replaceAll('_', ' ')}`,
                enablingTool: refusal?.enablingTool ?? 'get_food_safety_status',
                settlementCents: 0,
              },
            };
          }
          // No specialty programme is contracted on a processed finished
          // good, and its price authority is the engine register rather than
          // a commodity market quote. Refuse before any programme/identity
          // work and direct the agent to the outlets that can actually settle
          // the lot.
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId,
              productId: lot.productId,
              reason:
                'specialty contracts settle raw commodity crops; processed finished goods sell through the finished-good outlets',
              redirect: ['sell_direct', 'sell_product'],
              enablingTool: 'sell_direct',
              settlementCents: 0,
            },
          };
        }
        if (isFlowerLot(lot)) {
          const cooling = flowerLotCoolingGate(state, lot);
          if (!cooling.ok) {
            return {
              state,
              code: cooling.code,
              data: {
                lotId: lot.id,
                productId: lot.productId,
                reason: cooling.data.reason,
                enablingTool: cooling.data.enablingTool,
              },
            };
          }
        }
        const requested = numberArg(input, 'quantity', 0);
        if (!Number.isFinite(requested) || requested <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'quantity must be finite and positive' },
          };
        }
        if (requested > lot.quantity + 1e-9) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'quantity',
              lotId,
              requestedQuantity: requested,
              availableQuantity: lot.quantity,
              reason: 'requested quantity exceeds the lot available quantity',
            },
          };
        }
        const quantity = requested;
        if (!(quantity > 0)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'lot is empty', lotId },
          };
        }
        // The same whole-unit precision contract the spot outlet and the state
        // invariant enforce: grain and weight lots settle in safe integers,
        // while finished processed goods keep fractional mass.
        if (
          !lot.productId.startsWith('processed_') &&
          !Number.isSafeInteger(quantity)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'quantity',
              lotId,
              requestedQuantity: quantity,
              reason:
                'settlement quantity must be a non-negative safe integer for this lot unit',
            },
          };
        }
        // Reserved bushels cannot settle through a second outlet.
        const reservedCropShareBu = cropShareReservedQuantity(state, lot.id);
        if (reservedCropShareBu > 0) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              lotId,
              reservedCropShareBushels: reservedCropShareBu,
              reason: 'the lot is reserved for a pending crop-share settlement',
              enablingTool: 'settle_crop_share',
            },
          };
        }
        const reservedHaulBu = haulReservedQuantity(state, lot.id);
        if (quantity > Math.max(0, lot.quantity - reservedHaulBu) + 1e-9) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              lotId,
              quantity,
              reservedHaulBushels: reservedHaulBu,
              reason: 'quantity is reserved for a pending haul',
              enablingTool: 'haul_load',
            },
          };
        }
        const contractId = stringArgAny(input, 'contractId', 'contract_id');
        const contract =
          contractId.length === 0
            ? undefined
            : signedContractsFor(state)?.contracts.find(
                (candidate) => candidate.id === contractId,
              );
        if (contractId.length > 0) {
          if (contract === undefined || contract.status !== 'signed') {
            return {
              state,
              code: 'UNKNOWN_CONTRACT',
              data: {
                contractId,
                enablingTool: 'sign_specialty_contract',
              },
            };
          }
          const required = specialtyProgrammeTerms(
            contract.programmeId,
          ).documents;
          const missing = required.filter(
            (document) => !contract.documents.includes(document),
          );
          if (missing.length > 0) {
            return {
              state,
              code: 'MISSING_DOCUMENT',
              data: {
                contractId,
                missing,
                enablingTool: 'file_specialty_document',
              },
            };
          }
          if (contract.settledLotIds.includes(lotId)) {
            return {
              state,
              code: 'ALREADY_SETTLED',
              data: { contractId, lotId },
            };
          }
          const callerSlot = stringArgAny(input, 'deliverySlot', 'slot');
          if (
            contract.deliverySlot !== null &&
            callerSlot.length > 0 &&
            callerSlot !== contract.deliverySlot
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                contractId,
                requestSlot: callerSlot,
                bookedSlot: contract.deliverySlot,
                reason:
                  'the settlement deliverySlot does not match the booked contract slot',
                enablingTool: 'get_specialty_contract_status',
              },
            };
          }
        }
        if (contract !== undefined && contract.deliveryDay !== undefined) {
          const deliveryYearIndex =
            contract.deliveryYearIndex ?? state.clock.yearIndex;
          const daysUntilDelivery =
            (deliveryYearIndex - state.clock.yearIndex) * 365 +
            contract.deliveryDay -
            state.clock.day;
          if (daysUntilDelivery > 0) {
            return {
              state,
              code: 'DELIVERY_WINDOW_NOT_OPEN',
              data: {
                contractId: contract.id,
                deliveryDay: contract.deliveryDay,
                deliveryYearIndex,
                currentDay: state.clock.day,
                currentYearIndex: state.clock.yearIndex,
                daysUntilDelivery,
                reason:
                  'the contract delivery window opens on its delivery day',
                enablingTool: 'advance_one_day',
              },
            };
          }
          if (daysUntilDelivery < -SPECIALTY_DELIVERY_WINDOW_GRACE_DAYS) {
            return {
              state,
              code: 'DELIVERY_WINDOW_CLOSED',
              data: {
                contractId: contract.id,
                deliveryDay: contract.deliveryDay,
                deliveryYearIndex,
                currentDay: state.clock.day,
                currentYearIndex: state.clock.yearIndex,
                daysUntilDelivery,
                graceDays: SPECIALTY_DELIVERY_WINDOW_GRACE_DAYS,
                reason:
                  'the contract delivery window has closed; sign a new contract or appeal',
                enablingTool: 'sign_specialty_contract',
              },
            };
          }
        }
        // A suspended counterparty cannot receive a specialty contract settle,
        // matching the direct channel's standing gate.
        const settleBuyer = stringArgAny(input, 'buyer', 'buyerId');
        const buyerKey =
          contract?.buyer !== undefined && contract.buyer.length > 0
            ? contract.buyer
            : settleBuyer;
        if (buyerKey.length > 0) {
          const standingBlock = buyerStandingBlock(state, buyerKey);
          if (standingBlock !== null) {
            return {
              state,
              code: standingBlock.code,
              data: {
                buyer: buyerKey,
                ...(contract === undefined ? {} : { contractId: contract.id }),
                enablingTool: standingBlock.enablingTool,
              },
            };
          }
        }
        // Cumulative-volume guard: over-delivery above the commitment plus its
        // tolerance is refused; shortfall is priced from what is left, never a
        // per-lot recomputation.
        const deliveredBefore = contract?.deliveredQuantity ?? 0;
        if (
          contract?.committedQuantity !== undefined &&
          deliveredBefore + quantity >
            contract.committedQuantity * (1 + (contract.tolerancePct ?? 0)) +
              1e-9
        ) {
          return {
            state,
            code: 'CONTRACT_OVER_DELIVERY',
            data: {
              contractId: contract.id,
              committedQuantity: contract.committedQuantity,
              deliveredQuantity: deliveredBefore,
              requestedQuantity: quantity,
              tolerancePct: contract.tolerancePct ?? 0,
              reason:
                'delivery exceeds the contract commitment plus its tolerance',
              enablingTool: 'sign_specialty_contract',
            },
          };
        }
        if (contract !== undefined && isFlowerLot(lot)) {
          const headroom = flowerDemandHeadroom(state, lot.productId);
          if (headroom !== null && quantity > headroom.headroomBunches + 1e-9) {
            return {
              state,
              code: 'CAPACITY_EXCEEDED',
              data: {
                contractId: contract.id,
                crop: lot.productId,
                requestedBunches: quantity,
                headroomBunches: headroom.headroomBunches,
                demandCapBunches: headroom.demandCapBunches,
                settledBunches: headroom.settledBunches,
                reason:
                  'specialty delivery exceeds the daily florist demand headroom',
                enablingTool: 'sell_direct',
              },
            };
          }
        }
        const contractKind =
          typeof input['contractKind'] === 'string'
            ? (input['contractKind'] as string)
            : typeof input['crop'] === 'string'
              ? (input['crop'] as string)
              : undefined;
        const chain = seedChainForLot(state, lot);
        const fieldIdentity =
          chain.fieldId === undefined
            ? undefined
            : state.fields.find((field) => field.id === chain.fieldId)
                ?.specialtyIdentity;
        const claimedProgramme = knownProgramme(contractKind ?? null);
        if (
          claimedProgramme !== null &&
          contract === undefined &&
          lot.specialtyIdentity === undefined &&
          fieldIdentity === undefined
        ) {
          return {
            state,
            code: 'SPECIALTY_PROGRAMME_REQUIRED',
            data: {
              lotId,
              programmeId: claimedProgramme,
              reason:
                'specialty settlement needs a signed programme or a sampled persisted identity',
              enablingTool: 'sign_specialty_contract',
              settlementCents: 0,
            },
          };
        }
        const programmeId =
          contract?.programmeId ??
          knownProgramme(
            lot.specialtyIdentity?.programmeId ?? fieldIdentity?.programmeId,
          ) ??
          null;
        // A specialty outlet is not a generic commodity sale: without a signed
        // contract or a persisted programme identity there is no programme to
        // settle against, so the call fails closed instead of paying flat grain.
        if (programmeId === null) {
          return {
            state,
            code: 'SPECIALTY_PROGRAMME_REQUIRED',
            data: {
              lotId,
              ...(claimedProgramme === null
                ? {}
                : { programmeId: claimedProgramme }),
              reason:
                'specialty settlement needs a signed programme contract or a sampled persisted programme identity',
              enablingTool: 'sign_specialty_contract',
              settlementCents: 0,
            },
          };
        }
        if (isFlowerLot(lot) && programmeId !== FLORIST_PROGRAMME_ID) {
          return {
            state,
            code: 'SPECIALTY_PROGRAMME_REQUIRED',
            data: {
              lotId: lot.id,
              crop: lot.productId,
              reason: 'ornamental bunches need the recurring florist programme',
              enablingTool: 'sign_specialty_contract',
            },
          };
        }
        // Crop scope is enforced for every programme, not just flowers.
        if (!specialtyProgrammeAcceptsCrop(programmeId, lot.productId)) {
          return {
            state,
            code: UNIT_MISMATCH_CODE,
            data: {
              lotId: lot.id,
              crop: lot.productId,
              programmeId,
              reason: 'crop scope does not match the programme',
            },
          };
        }
        if (isFloristProgramme(programmeId) || isFlowerLot(lot)) {
          const expectedUnit = specialtyProgrammeUnit(programmeId);
          const oilseedPoundsEquivalent =
            expectedUnit === 'bu' &&
            lot.unit === 'lb' &&
            isGrainWeightLot(lot) &&
            !isFlowerLot(lot);
          if (lot.unit !== expectedUnit && !oilseedPoundsEquivalent) {
            return {
              state,
              code: UNIT_MISMATCH_CODE,
              data: {
                lotId: lot.id,
                crop: lot.productId,
                programmeId,
                expectedUnit,
                actualUnit: lot.unit,
                reason: 'programme unit does not match the lot',
              },
            };
          }
        }
        if (isFloristProgramme(programmeId ?? undefined)) {
          const acceptedGrades = FLOWER_GRADES.filter(
            (grade) => grade !== 'cull',
          );
          if (
            typeof lot.grade !== 'string' ||
            !acceptedGrades.includes(
              lot.grade as (typeof acceptedGrades)[number],
            )
          ) {
            return {
              state,
              code: 'UNACCEPTED_GRADE',
              data: {
                lotId: lot.id,
                crop: lot.productId,
                grade: lot.grade ?? null,
                accepted: [...acceptedGrades],
                enablingTool: 'sample_lot',
              },
            };
          }
        }
        const allowedVarietyIds = catalogVarietyIdsForLot(
          context?.catalog?.varieties,
          lot,
        );
        const gateOptions =
          allowedVarietyIds === undefined ? {} : { allowedVarietyIds };
        const identity =
          programmeId === null
            ? undefined
            : deriveIdentityRecord(state, lot, programmeId, gateOptions);
        const gates =
          identity === undefined
            ? undefined
            : specialtyIdentityGates(
                programmeId as string,
                identity,
                gateOptions,
              );
        const usesPersistedGates =
          (contract !== undefined ||
            lot.specialtyIdentity !== undefined ||
            fieldIdentity !== undefined) &&
          gates !== undefined;
        const identityFailures =
          usesPersistedGates && gates !== undefined && !gates.allMet
            ? specialtyIdentityFailures(gates)
            : [];
        if (usesPersistedGates && gates !== undefined && !gates.allMet) {
          // An identity-failed specialty lot keeps its id and the premium is
          // forfeited. Any programme whose crop has a commodity quote may take
          // the published failed-lot haircut through the explicit feed
          // diversion; without a diversion the gates fail closed.
          if (input['diversion'] === 'feed') {
            const diversionMarket = state.market ?? createMarketState();
            const commodityPriceCents = marketPrice(
              diversionMarket,
              marketCrop(lot.productId),
            );
            if (commodityPriceCents === null || !(commodityPriceCents > 0)) {
              return {
                state,
                code: 'INVALID_SALE',
                data: { lotId, reason: 'no market price available' },
              };
            }
            const failedPriceCentsPerBu =
              failedLotPriceCents(commodityPriceCents);
            const diversionCents = Math.round(quantity * failedPriceCentsPerBu);
            return postSpecialtySettlement(
              {
                ...state,
                inventory: consumeInventoryQuantity(
                  state.inventory,
                  lotId,
                  quantity,
                ),
              },
              input,
              `${programmeId ?? 'specialty'}_feed_diversion`,
              diversionCents,
              {
                settlementCents: diversionCents,
                lotId,
                quantity,
                grade: 'feed',
                diversion: 'feed',
                failedPriceCentsPerBu,
                ignoredArgs:
                  numberArg(input, 'priceCentsPerUnit', 0) > 0
                    ? ['priceCentsPerUnit']
                    : [],
                identityFailures,
                identityGates: gates,
                identityRecord: identity,
                ...(contract === undefined ? {} : { contractId: contract.id }),
              },
              certificationContext,
              programmeId,
            );
          }
          const gateRemediation = specialtyGateEnablingTools(identityFailures);
          return {
            state,
            code: 'IDENTITY_GATES_FAILED',
            data: {
              lotId,
              programmeId,
              failed: identityFailures,
              enablingTools: gateRemediation,
              enablingTool:
                specialtyGateEnablingTool(identityFailures) ?? 'sample_lot',
              identityGates: gates,
              identityRecord: identity,
              settlementCents: 0,
              ...(contract === undefined ? {} : { contractId: contract.id }),
            },
          };
        }
        // A signed, document-complete contract is the only authority for an
        // identity-preserved premium: a persisted programme label on a
        // gate-waived lot can no longer settle the premium without one.
        if (contract === undefined && programmeId !== null) {
          return {
            state,
            code: 'SPECIALTY_PROGRAMME_REQUIRED',
            data: {
              lotId,
              programmeId,
              reason:
                'identity-preserved settlement requires a signed specialty contract',
              enablingTool: 'sign_specialty_contract',
              settlementCents: 0,
            },
          };
        }
        // Food-grade oats carry a published 12-13% moisture and 32 lb/bu
        // test-weight spec beyond the paperwork gates: an off-spec lot keeps
        // its id but loses the premium and settles at the CONTRACT_FALLBACK_FACTOR
        // spot band with the refusal reason recorded.
        const foodGradeOatsFailure =
          programmeId === 'food_grade_oats'
            ? foodGradeOatsSpecFailure(lot)
            : null;
        const passedSpec =
          usesPersistedGates &&
          gates?.allMet === true &&
          foodGradeOatsFailure === null;
        const cleanoutMet = gates?.cleanout ?? false;
        const offTypeMet = gates?.offType ?? false;
        const identityData: SpecialtyIdentityRecord =
          identity === undefined
            ? {}
            : {
                programmeId: programmeId as string,
                ...(identity.approvedSkuId === undefined
                  ? {}
                  : { approvedSkuId: identity.approvedSkuId }),
              };
        const settledState = withLotIdentity(state, lotId, identityData);
        const saleConditions = saleConditionProvenance(state, lot);
        const market = state.market ?? createMarketState();
        const marketPriceCents =
          marketPrice(market, marketCrop(lot.productId)) ?? 0;
        if (!(marketPriceCents > 0)) {
          return {
            state,
            code: 'INVALID_SALE',
            data: { lotId, reason: 'no market price available' },
          };
        }
        const callerPrice = numberArg(input, 'priceCentsPerUnit', 0);
        // Grade is a persisted lot fact. A caller label cannot regrade a cull
        // bunch into a premium bunch at this outlet.
        const flowerLot = isFlowerLot(lot);
        let gradeInput: string;
        if (flowerLot) {
          const persisted = persistedFlowerSaleGrade(lot);
          if (
            typeof persisted !== 'string' ||
            persisted.length === 0 ||
            !isFlowerGrade(persisted)
          ) {
            return {
              state,
              code: 'UNACCEPTED_GRADE',
              data: {
                lotId,
                reason: 'flower lot has no recognised persisted sale grade',
                settlementCents: 0,
                payableCents: 0,
                enablingTool: 'sample_lot',
              },
            };
          }
          gradeInput = persisted;
        } else {
          // One settlement-grade authority at every outlet: heating, wet
          // holding, chilling and co-storage bin mixing cap the lot to
          // `sample` here exactly as at spot, elevator and direct, so a
          // better persisted grade cannot be arbitraged through a contract.
          const gatedGrade = settlementGradeForLot(state, lot);
          gradeInput =
            typeof gatedGrade === 'string' && gatedGrade.length > 0
              ? gatedGrade
              : typeof lot.grade === 'string' && lot.grade.length > 0
                ? lot.grade
                : 'grade_1';
        }
        // Contamination state is a persisted lot fact (Fusarium rejection,
        // DON risk above the published reject band, egg contamination); a
        // caller `contaminated` flag is never authority.
        const lotContaminated =
          !flowerLot &&
          (lot.fusariumRejected === true ||
            (typeof lot.donRiskPct === 'number' &&
              Number.isFinite(lot.donRiskPct) &&
              lot.donRiskPct >= MALTING_DON_REJECT_RISK_PCT) ||
            eggLotContaminationShare(lot) > 0);
        const grade = contaminationDowngrade(gradeInput, lotContaminated);
        // The settled lot value carries the earned quality/IP premium; the
        // graded market quote is the floor and the no-value fallback. A caller
        // price mark is never used.
        const settledPricing = settledLotPriceCents({
          quantity: lot.quantity,
          ...(typeof lot.valueCents === 'number' && lot.valueCents > 0
            ? { valueCents: lot.valueCents }
            : {}),
          ...(typeof (lot as { valueCentsPerUnit?: unknown })
            .valueCentsPerUnit === 'number'
            ? {
                valueCentsPerUnit: (
                  lot as { valueCentsPerUnit?: number | null }
                ).valueCentsPerUnit,
              }
            : {}),
          ...(typeof (lot as { settledValueFactor?: unknown })
            .settledValueFactor === 'number'
            ? {
                settledValueFactor: (
                  lot as { settledValueFactor?: number | null }
                ).settledValueFactor,
                stateDerivedValueFactor: true,
              }
            : {}),
          ...(typeof (lot as { qualityIndex?: unknown }).qualityIndex ===
          'number'
            ? {
                qualityIndex: (lot as { qualityIndex?: number | null })
                  .qualityIndex,
              }
            : {}),
          basePriceCentsPerUnit: marketPriceCents,
          grade,
          // A graded post-harvest lot carries an engine-owned register price
          // that includes the packhouse premium: its book value is a cost
          // basis, and this outlet must not cap it at the raw market quote.
          marketPriceCentsPerUnit:
            isGradedLotId(lot.id) &&
            gradedLotPriceCentsPerUnit(lot) !== undefined
              ? Math.max(
                  marketPriceCents,
                  gradedLotPriceCentsPerUnit(lot) ?? marketPriceCents,
                )
              : marketPriceCents,
          ...(isGradedLotId(lot.id) ? { bookValueIsCostBasisOnly: true } : {}),
          ...lotQualityPricingInputs(lot, contract !== undefined),
        });
        if (settledPricing.refusal !== undefined) {
          return {
            state: withSaleRefusalPersisted(
              state,
              lotId,
              settledPricing.refusal,
            ),
            code: settledPricing.refusal.code,
            data: {
              lotId,
              reason: settledPricing.refusal.reason,
              settlementCents: 0,
              payableCents: 0,
              ...(settledPricing.refusal.enablingTool === undefined
                ? {}
                : { enablingTool: settledPricing.refusal.enablingTool }),
              ...(settledPricing.disposal === undefined
                ? {}
                : { disposal: settledPricing.disposal }),
            },
          };
        }
        const outletId =
          typeof input['outlet'] === 'string' && input['outlet'].length > 0
            ? input['outlet']
            : typeof input['buyer'] === 'string' && input['buyer'].length > 0
              ? input['buyer']
              : null;
        const potatoGradeDecision =
          outletId !== null &&
          (outletId === 'processor' ||
            outletId === 'food_hub' ||
            outletId === 'direct_csa') &&
          marketCrop(lot.productId) === 'potato'
            ? potatoOutletGradeDecision(outletId, grade)
            : undefined;
        if (potatoGradeDecision === 'refuse') {
          return {
            state,
            code: 'UNACCEPTED_GRADE',
            data: {
              lotId,
              outlet: outletId,
              grade,
              settlementCents: 0,
              payableCents: 0,
              reason: `potato grade ${grade} is refused at ${outletId}`,
              enablingTool: 'get_specialty_terms',
            },
          };
        }
        const price = settledPricing.priceCentsPerUnit;
        const ignoredArgs: string[] = [
          ...(callerPrice > 0 ? ['priceCentsPerUnit'] : []),
        ];
        // The malting branch is contract-only, so a caller `malting` flag is
        // never authority for it; echo it rather than silently dropping it.
        if (
          input['malting'] !== undefined &&
          !ignoredArgs.includes('malting')
        ) {
          ignoredArgs.push('malting');
        }
        // A recurring florist contract has no caller discount or grade/variety
        // knob: the premium is state-derived and shortfall-priced only.
        const floristProgramme = isFloristProgramme(programmeId ?? undefined);
        const callerDiscount = floristProgramme
          ? 0
          : numberArg(input, 'discountCents', 0);
        const appliedDiscount = clampSpecialtyDiscountCents(
          callerDiscount,
          quantity,
          false,
        );
        if (callerDiscount !== appliedDiscount)
          ignoredArgs.push('discountCents');
        const oilseedLbPerBu = isGrainWeightLot(lot)
          ? grainWeightLbPerBushel(lot.productId)
          : undefined;
        // The contract's stored premium is the agreed rate; the programme table
        // is only the fallback when no contract is bound. The engine cap still
        // applies to whatever rate is used.
        const agreedPremiumCentsPerBu =
          contract?.premiumCentsPerBu ??
          specialtyProgrammePremiumCentsPerBu(programmeId ?? undefined);
        const ipPremiumCentsPerBu = usesPersistedGates
          ? Math.min(MAX_IP_PREMIUM_CENTS_PER_BU, agreedPremiumCentsPerBu) /
            (oilseedLbPerBu ?? 1)
          : 0;
        for (const ignored of [
          'passedSpec',
          'ipPremiumCentsPerBu',
          'cleanoutHoursLogged',
          'cleanoutHoursRequired',
          'offTypePct',
          'isolationDistanceM',
          'grade',
          'variety',
          'varietyApproved',
          'contaminated',
        ]) {
          if (input[ignored] !== undefined && !ignoredArgs.includes(ignored)) {
            ignoredArgs.push(ignored);
          }
        }
        const ipSettlementCents = usesPersistedGates
          ? foodGradeOatsFailure !== null
            ? Math.round(quantity * contractFallbackPriceCents(price))
            : identityPreservedSettlementCents({
                quantityBu: quantity,
                commodityPriceCentsPerBu: price,
                ipPremiumCentsPerBu,
                passedSpec,
              })
          : undefined;
        // The persisted honey oversupply discount is booked at sale, never
        // left as advisory reporting beside the cash posting.
        const oversupplyDiscountCents = honeyOversupplyDiscountForSale(
          lot,
          quantity,
        );
        // The premium-bearing IP settlement, not the flat commodity amount, posts to
        // cash. Shortfall prices from the committed quantity recorded at signing, never
        // a caller discount. A recurring florist contract can deliver its
        // commitment across several lots inside the delivery window, so it is
        // not penalised mid-window: the nightly miss sweep charges any
        // remaining shortfall once the grace window closes.
        const cumulativeShortfall =
          contract?.committedQuantity === undefined
            ? 0
            : Math.max(
                0,
                contract.committedQuantity - deliveredBefore - quantity,
              );
        const shortfallUnits = isFloristProgramme(programmeId ?? undefined)
          ? 0
          : cumulativeShortfall;
        const shortfallPenaltyCents = specialtyShortfallCents(
          programmeId ?? undefined,
          shortfallUnits,
        );
        // `ipSettlementCents` already adds the IP premium when the spec passed
        // and applies the published failed-lot discount when it did not, so it
        // is the payable figure on a gated sale. `max(amount, ipSettlement)`
        // always picked the full commodity amount and erased that discount.
        const ipBaseCents = Math.max(
          0,
          (ipSettlementCents ?? 0) - appliedDiscount,
        );
        const ipPayableCents = Math.max(
          0,
          ipBaseCents - oversupplyDiscountCents - shortfallPenaltyCents,
        );
        const remainingCommitment =
          contract?.committedQuantity === undefined
            ? null
            : Math.max(
                0,
                contract.committedQuantity - deliveredBefore - quantity,
              ); // Published trap: a missed delivery window or short delivery costs
        // counterparty standing. The delta is keyed by the named buyer (or the
        // programme when no buyer was supplied) and only ever moves downward.
        const contractDaysLate =
          contract?.deliveryDay === undefined
            ? 0
            : deliveryDaysLate(
                contract.deliveryDay,
                contract.deliveryYearIndex ?? state.clock.yearIndex,
                state.clock.day,
                state.clock.yearIndex,
              );
        const standingKey =
          typeof input['buyer'] === 'string' && input['buyer'].length > 0
            ? (input['buyer'] as string)
            : (programmeId ?? 'specialty');
        const standingDelta =
          contract === undefined
            ? 0
            : contractDaysLate > 0
              ? deliveryWindowStandingDelta(contractDaysLate)
              : shortfallUnits > 0
                ? -Math.min(
                    10,
                    Math.max(
                      1,
                      Math.round(
                        (shortfallUnits /
                          Math.max(1, contract.committedQuantity ?? 1)) *
                          10,
                      ),
                    ),
                  )
                : 0;
        let standingAdjustedState = settledState;
        let buyerStandingAfter: number | null = null;
        if (standingDelta !== 0) {
          const prior = settledState.extendedSystems?.marketSalePaths;
          const current = prior?.counterpartyStanding?.[standingKey] ?? 70;
          buyerStandingAfter = clampStanding(current + standingDelta);
          standingAdjustedState = {
            ...settledState,
            extendedSystems: {
              ...settledState.extendedSystems,
              marketSalePaths: {
                contracts: prior?.contracts ?? 0,
                ...prior,
                counterpartyStanding: {
                  ...(prior?.counterpartyStanding ?? {}),
                  [standingKey]: buyerStandingAfter,
                },
              },
            },
          };
        }
        const standingData =
          standingDelta === 0
            ? {}
            : {
                counterpartyStandingDelta: standingDelta,
                counterpartyStanding: buyerStandingAfter,
                counterparty: standingKey,
              };
        // Malting-barley contract wiring: the published 9-12.5% protein band, moisture
        // and germination decide premium vs feed fallback; a claim without spec is
        // rejected. Only a persisted signed contract selects this branch; caller labels are ignored.
        const wantsMalting =
          contract !== undefined && contract.programmeId === 'malting_barley';
        if (
          contractKind !== undefined &&
          contractKind !== contract?.programmeId &&
          !ignoredArgs.includes('contractKind')
        ) {
          ignoredArgs.push('contractKind');
        }
        const contractLabel =
          typeof contractKind === 'string' && contractKind.length > 0
            ? contractKind
            : 'specialty';
        if (wantsMalting) {
          const report = lot.harvestReport;
          for (const key of ['proteinPct', 'moisturePct', 'germinationPct']) {
            if (input[key] !== undefined && !ignoredArgs.includes(key)) {
              ignoredArgs.push(key);
            }
          }
          if ((lot.proteinPct ?? report?.proteinPct) === undefined) {
            return {
              state,
              code: 'MALTING_SPEC_REQUIRED',
              data: {
                reason:
                  'malting settlement requires a harvest report with a persisted protein spec',
                enablingTool: 'get_specialty_terms',
                specBand: {
                  proteinPct: [
                    MALTING_PROTEIN_BAND_PCT.min,
                    MALTING_PROTEIN_BAND_PCT.max,
                  ],
                  moisturePct: [0, 13.5],
                  germinationPct: [95, 100],
                },
                settlementCents: 0,
                grade,
                ignoredArgs,
                cleanoutMet,
                offTypeMet,
                ...(gates === undefined ? {} : { identityGates: gates }),
              },
            };
          }
          const claim = maltingClaimForLot({
            proteinPct: lot.proteinPct ?? report?.proteinPct,
            moisturePct:
              typeof lot.moisturePct === 'number' ? lot.moisturePct : null,
            germinationPct: lot.germinationPct ?? report?.germinationPct,
            donRiskPct: lot.donRiskPct,
            fusariumRejected: lot.fusariumRejected,
            cumulativeQuality: report?.cumulativeDailyQuality,
          });
          const cumulativeQuality = report?.cumulativeDailyQuality;
          const qualityMet =
            typeof cumulativeQuality !== 'number' ||
            !Number.isFinite(cumulativeQuality) ||
            cumulativeQuality >= 0.75;
          const harvestedGrade = effectiveGradeForLot(lot);
          const specsMet =
            claim.accepted &&
            harvestedGrade === 'malting' &&
            qualityMet &&
            (!usesPersistedGates || passedSpec);
          if (claim.missingSpec) {
            return {
              state,
              code: 'MALTING_SPEC_REQUIRED',
              data: {
                reason: claim.reason,
                enablingTool: 'get_specialty_terms',
                specBand: {
                  proteinPct: [
                    MALTING_PROTEIN_BAND_PCT.min,
                    MALTING_PROTEIN_BAND_PCT.max,
                  ],
                  moisturePct: [0, 13.5],
                  germinationPct: [95, 100],
                },
                settlementCents: 0,
                grade,
                ...(ipSettlementCents === undefined
                  ? {}
                  : { ipSettlementCents }),
                cleanoutMet,
                offTypeMet,
                ...(gates === undefined ? {} : { identityGates: gates }),
                ...(identityFailures.length > 0
                  ? gateRemediationData(identityFailures)
                  : {}),
              },
            };
          }
          // Caller price marks are ignored. The engine pays an in-spec
          // contract premium over the settled price and a lower feed price for
          // failed spec, so the two outcomes cannot settle at the same cash.
          if (
            typeof input['feedPriceCentsPerBu'] === 'number' &&
            Number.isFinite(input['feedPriceCentsPerBu']) &&
            input['feedPriceCentsPerBu'] > 0
          ) {
            ignoredArgs.push('feedPriceCentsPerBu');
          }
          if (
            typeof input['maltingPriceCentsPerBu'] === 'number' &&
            Number.isFinite(input['maltingPriceCentsPerBu']) &&
            input['maltingPriceCentsPerBu'] > 0
          ) {
            ignoredArgs.push('maltingPriceCentsPerBu');
          }
          const feedPrice = Math.max(
            1,
            price - MALTING_FEED_DISCOUNT_CENTS_PER_BU,
          );
          // The in-band quality gradient rides the premium so two in-spec
          // lots cannot settle at the same flat cash. The helper is the same
          // authority spot and elevator use.
          const qualityAdjustment = maltingBarleyPriceAdjustment({
            grade: harvestedGrade,
            proteinPct: lot.proteinPct ?? report?.proteinPct,
            moisturePct:
              typeof lot.moisturePct === 'number' ? lot.moisturePct : null,
            germinationPct: lot.germinationPct ?? report?.germinationPct,
            donRiskPct: lot.donRiskPct,
            fusariumRejected: lot.fusariumRejected,
          });
          const contractPrice =
            price +
            (qualityAdjustment.applied
              ? qualityAdjustment.premiumCentsPerBu
              : MALTING_PREMIUM_CENTS_PER_BU);
          const callerMaltingDiscount = numberArg(input, 'discountCents', 0);
          const appliedMaltingDiscount = clampSpecialtyDiscountCents(
            callerMaltingDiscount,
            quantity,
            true,
          );
          if (
            callerMaltingDiscount !== appliedMaltingDiscount &&
            !ignoredArgs.includes('discountCents')
          ) {
            ignoredArgs.push('discountCents');
          }
          const maltingSettlementCents = maltingBarleySettlementCents({
            quantity,
            contractPriceCents: contractPrice,
            feedPriceCents: feedPrice,
            discountCents: appliedMaltingDiscount,
            specsMet,
          });
          return postSpecialtySettlement(
            {
              ...standingAdjustedState,
              inventory: consumeInventoryQuantity(
                standingAdjustedState.inventory,
                lotId,
                quantity,
              ),
            },
            input,
            contractLabel,
            maltingSettlementCents,
            {
              settlementCents: maltingSettlementCents,
              lotId,
              ...saleConditions,
              oversupplyDiscountCents,
              ignoredArgs,
              grade: specsMet ? 'malting' : 'feed',
              maltingSettlementCents,
              maltingSpecsMet: specsMet,
              maltingReason: claim.reason,
              maltingPriceCentsPerBu: Math.round(
                maltingSettlementCents / Math.max(1, quantity),
              ),
              contractPriceCentsPerBu: contractPrice,
              feedPriceCentsPerBu: feedPrice,
              ...(ipSettlementCents === undefined ? {} : { ipSettlementCents }),
              cleanoutMet,
              offTypeMet,
              ...(contract === undefined
                ? {}
                : {
                    contractId: contract.id,
                    ...(contract.committedQuantity === undefined
                      ? {}
                      : { committedQuantity: contract.committedQuantity }),
                    ...(remainingCommitment === null
                      ? {}
                      : { remainingCommitment }),
                  }),
              ...standingData,
              ...(gates === undefined ? {} : { identityGates: gates }),
              ...(identityFailures.length > 0
                ? gateRemediationData(identityFailures)
                : {}),
              ...(identity === undefined ? {} : { identityRecord: identity }),
            },
            certificationContext,
            contract?.programmeId ?? programmeId,
          );
        }
        const potatoGradeAdvisory = potatoGradeDecision;
        return postSpecialtySettlement(
          {
            ...standingAdjustedState,
            inventory: consumeInventoryQuantity(
              standingAdjustedState.inventory,
              lotId,
              quantity,
            ),
          },
          input,
          contractLabel,
          ipPayableCents,
          {
            settlementCents: ipPayableCents,
            ...(potatoGradeAdvisory === undefined
              ? {}
              : { potatoGradeAdvisory }),
            lotId,
            quantity,
            ...(flowerLot ? { crop: lot.productId } : {}),
            ...saleConditions,
            oversupplyDiscountCents,
            shortfallQuantity: shortfallUnits,
            shortfallPenaltyCents,
            ignoredArgs,
            grade,
            priceCentsPerUnit: price,
            ipPremiumCentsPerBu,
            premiumCentsPerUnit: ipPremiumCentsPerBu,
            premiumUnit: specialtyProgrammeUnit(programmeId),
            ...(ipSettlementCents === undefined ? {} : { ipSettlementCents }),
            ...(foodGradeOatsFailure === null
              ? {}
              : {
                  foodGradeOatsSpecFailure: foodGradeOatsFailure,
                  settlementMode: 'spot_fallback' as const,
                  fallbackFactor: CONTRACT_FALLBACK_FACTOR,
                }),
            settlementUnit: specialtyProgrammeUnit(programmeId ?? undefined),
            recurring: specialtyProgrammeRecurring(programmeId ?? undefined),
            ...(contract === undefined
              ? {}
              : {
                  contractId: contract.id,
                  ...(contract.committedQuantity === undefined
                    ? {}
                    : {
                        committedQuantity: contract.committedQuantity,
                        deliveredQuantity: deliveredBefore + quantity,
                      }),
                  ...(remainingCommitment === null
                    ? {}
                    : { remainingCommitment }),
                }),
            ...standingData,
            cleanoutMet,
            offTypeMet,
            ...(gates === undefined ? {} : { identityGates: gates }),
            ...(identityFailures.length > 0
              ? gateRemediationData(identityFailures)
              : {}),
            ...(identity === undefined ? {} : { identityRecord: identity }),
          },
          certificationContext,
          programmeId,
        );
      },
    },
  },
  {
    order: 39.9,
    tool: {
      name: 'condition_seed_lot',
      domain: 'markets',
      action: 'condition_seed_lot',
      phase: 'M/A/E',
      description:
        'Condition a harvested crop grown from an approved seed SKU into a certified seed lot (purity, germination, vigour, trait licence from the planted seed chain) at a priced conditioning cost. Requires a signed specialty contract whose programme approves the planted SKU.',
      inputSchema: schemaWithExtraArgs('condition_seed_lot', 'markets', {
        lotId: { type: 'string' },
        lot_id: { type: 'string' },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        if (lotId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'lotId is required' },
          };
        }
        const result = conditionSeedLot(state, lotId, state.clock);
        if (!result.ok) {
          return { state, code: result.code, data: result.data };
        }
        const lot = result.state.inventory.find(
          (candidate) => candidate.id === lotId,
        );
        return {
          state: result.state,
          code: 'OK',
          data: {
            lotId,
            costCents: result.costCents,
            alreadyConditioned: result.alreadyConditioned,
            seedLot: lot?.seedLot ?? null,
            approvedSkuId: lot?.specialtyIdentity?.approvedSkuId ?? null,
          },
        };
      },
    },
  },
  {
    order: 39.95,
    tool: {
      name: 'sell_seed',
      domain: 'markets',
      action: 'sell_seed',
      phase: 'M/A/E',
      description:
        'Sell a conditioned certified seed lot at the state-derived seed-production price. Unconditioned, off-quality or contaminated seed lots are refused; a fully contaminated lot returns SEED_DISPOSAL with no payable cash.',
      inputSchema: schemaWithExtraArgs('sell_seed', 'markets', {
        lotId: { type: 'string' },
        lot_id: { type: 'string' },
        quantity: { type: 'number' },
        qty: { type: 'number' },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        if (lotId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'lotId is required' },
          };
        }
        const lot = state.inventory.find((candidate) => candidate.id === lotId);
        if (lot === undefined) {
          return { state, code: 'UNKNOWN_LOT', data: { lotId } };
        }
        const gate = seedLotExitGate(lot);
        if (!gate.ok) {
          return {
            state,
            code: gate.code,
            data: {
              lotId,
              reason: gate.reason,
              settlementCents: 0,
              ...(gate.enablingTool === undefined
                ? {}
                : { enablingTool: gate.enablingTool }),
            },
          };
        }
        const requestedQuantity = numberArg(
          input,
          'quantity',
          numberArg(input, 'qty', lot.quantity),
        );
        if (
          !Number.isFinite(requestedQuantity) ||
          requestedQuantity <= 0 ||
          requestedQuantity > lot.quantity
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId,
              field: 'quantity',
              requestedQuantity,
              availableQuantity: lot.quantity,
            },
          };
        }
        const priceCentsPerUnit = seedSalePriceCentsPerUnit(state, lot);
        if (priceCentsPerUnit <= 0) {
          return {
            state,
            code: 'INVALID_SALE',
            data: { lotId, reason: 'no seed sale price is available' },
          };
        }
        const quantity = requestedQuantity;
        const payableCents = Math.round(quantity * priceCentsPerUnit);
        const consumed: FarmState = {
          ...state,
          inventory: consumeInventoryQuantity(state.inventory, lotId, quantity),
        };
        return postSpecialtySettlement(
          consumed,
          input,
          'seed_sale',
          payableCents,
          {
            lotId,
            quantity,
            unit: lot.unit,
            productId: lot.productId,
            approvedSkuId: lot.specialtyIdentity?.approvedSkuId ?? null,
            priceCentsPerUnit,
            settlementCents: payableCents,
            ignoredArgs: [
              ...(input['priceCentsPerUnit'] === undefined
                ? []
                : ['priceCentsPerUnit']),
            ],
          },
          undefined,
          lot.specialtyIdentity?.programmeId ?? null,
        );
      },
    },
  },
];

/**
 * Reserve keys counts the reservations consumed below; slot keys count usage.
 */
function slotReservationKey(buyer: string, slot: string): string {
  return `reserved:${buyer}:${slot}`;
}

/** Slot usage key. */
function slotUsageKey(buyer: string, slot: string): string {
  return `slot:${buyer}:${slot}`;
}

/**
 * Records a processor delivery-slot reservation (intent without cash).
 * Slot counts live in marketSalePaths.directSales under slot keys.
 */
function reserveProcessorSlot(
  state: FarmState,
  input: Record<string, unknown>,
  buyer: string,
  slot: string,
): {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
} {
  const prior = state.extendedSystems?.marketSalePaths;
  const key = slotReservationKey(buyer, slot);
  const reservations = (prior?.directSales?.[key] ?? 0) + 1;
  const requestedDay = numberArg(input, 'deliveryDay', state.clock.day);
  const dueDay = Math.min(365, Math.max(1, Math.round(requestedDay)));
  const quantity = Math.max(1, numberArg(input, 'quantity', 1));
  const scheduledId = `SPEC-DELIV-${buyer}-${slot}-${state.clock.yearIndex}-${state.clock.day}-${reservations}`;
  return {
    state: {
      ...state,
      scheduled: [
        ...state.scheduled,
        {
          id: scheduledId,
          dueDay,
          dueYearIndex: state.clock.yearIndex,
          kind: 'delivery',
          amountCents: null,
          productId: buyer,
          quantity,
        },
      ],
      extendedSystems: {
        ...state.extendedSystems,
        marketSalePaths: {
          contracts: prior?.contracts ?? 0,
          ...prior,
          directSales: { ...(prior?.directSales ?? {}), [key]: reservations },
        },
      },
    },
    code: 'SLOT_RESERVED',
    data: { buyer, slot, reservations, dueDay, scheduledId },
  };
}

function saleConditionProvenance(
  state: FarmState,
  lot: InventoryLotState,
): Record<string, unknown> {
  if (lot.productId.startsWith('processed_')) {
    const batch = state.extendedSystems?.valueAdded?.batches.find(
      (entry) => entry.outputLotId === lot.id,
    );
    if (batch !== undefined) {
      return {
        packaged: batch.packagingState?.packaged ?? false,
        packagingCostCents: batch.packagingState?.costCents ?? 0,
        shelfLifeDays: effectiveShelfLifeDays(state, batch),
      };
    }
  }
  if (isFlowerLot(lot)) {
    const holdingTempC = lot.storageQuality?.holdingTempC;
    const holdingRhPct = lot.storageQuality?.holdingRhPct;
    if (holdingTempC !== undefined || holdingRhPct !== undefined) {
      return {
        coolerSetpoints: {
          holdingTempC: holdingTempC ?? null,
          holdingRhPct: holdingRhPct ?? null,
        },
      };
    }
  }
  return {};
}

/**
 * Posts the specialty settlement as a cash/crop_sales ledger memo and
 * consumes one processor delivery slot when buyer + deliverySlot are given:
 * an outstanding reservation is consumed first, otherwise the settle is a
 * walk-in (slot counts live in marketSalePaths.directSales under slot keys).
 */
function postSpecialtySettlement(
  state: FarmState,
  input: Record<string, unknown>,
  label: string,
  payableCents: number,
  data: Record<string, unknown>,
  certification?: {
    readonly cropId: string;
    readonly definitions: readonly CertificationDefinition[];
    readonly seed: string;
  },
  programmeIdForTerms?: string | null,
): {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
} {
  let next = state;
  let certificationPremiumPct = 0;
  let certificationWithheldReason: string | null = null;
  let certificationEnrolledAcres = 0;
  let certificationSaleUnits: number | null = null;
  let certificationProrationBasis = '';
  let certificationAnnualValueCapCents = 0;
  let certificationEligibleSaleValueCents = 0;
  let certificationFraudCaught = false;
  let certificationRecordsIncomplete: readonly string[] = [];
  let certificationSuspended: readonly string[] = [];
  if (certification !== undefined) {
    const outcome = resolveCertificationSale({
      state: next,
      definitions: certification.definitions,
      cropId: certification.cropId,
      seed: certification.seed,
      clock: next.clock,
      ...(typeof data['quantity'] === 'number'
        ? { saleUnits: data['quantity'] }
        : {}),
      saleValueCents: payableCents,
      recordViolation,
    });
    next = outcome.state;
    certificationPremiumPct = outcome.premiumPct;
    certificationWithheldReason = outcome.premiumWithheldReason;
    certificationEnrolledAcres = outcome.enrolledAcres;
    certificationSaleUnits = outcome.saleUnits;
    certificationProrationBasis = outcome.prorationBasis;
    certificationAnnualValueCapCents = outcome.annualEligibleValueCents;
    certificationEligibleSaleValueCents = outcome.eligibleSaleValueCents;
    certificationFraudCaught = outcome.fraudCaught;
    certificationRecordsIncomplete = outcome.recordsIncompleteApplicationIds;
    certificationSuspended = outcome.suspendedApplicationIds;
  }
  const payable = Math.max(
    0,
    Math.round(payableCents * (1 + certificationPremiumPct / 100)),
  );
  const settledData = {
    ...data,
    ...(certificationPremiumPct > 0 ? { certificationPremiumPct } : {}),
    ...(certificationFraudCaught ? { certificationFraudCaught: true } : {}),
    ...(certificationWithheldReason === null
      ? {}
      : {
          premiumWithheldReason: certificationWithheldReason,
          recordsIncompleteApplicationIds: certificationRecordsIncomplete,
          suspendedApplicationIds: certificationSuspended,
          enablingTool: 'log_certification_record',
        }),
    ...(certification === undefined
      ? {}
      : {
          enrolledAcres: certificationEnrolledAcres,
          certificationSaleUnits,
          certificationProrationBasis,
          certificationAnnualValueCapCents,
          certificationEligibleSaleValueCents,
        }),
  };
  if (payable > 0) {
    const ledger = postLedgerEntry(
      next.ledger,
      next.clock,
      `Specialty settlement ${label}`,
      [
        { accountId: 'cash', direction: 'debit', amountCents: payable },
        {
          accountId: 'crop_sales',
          direction: 'credit',
          amountCents: payable,
        },
      ],
    );
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    };
  }
  const boundContractId = stringArgAny(input, 'contractId', 'contract_id');
  const boundSnapshot =
    boundContractId.length === 0
      ? undefined
      : next.extendedSystems?.signedSpecialtyContracts?.contracts.find(
          (contract) => contract.id === boundContractId,
        );
  // A bound contract owns the booked buyer and delivery slot: the caller's
  // settlement arguments cannot re-route the slot counters to another buyer
  // or an unbooked slot.
  const buyer =
    boundSnapshot?.buyer !== undefined && boundSnapshot.buyer.length > 0
      ? boundSnapshot.buyer
      : typeof input['buyer'] === 'string' && input['buyer'].length > 0
        ? input['buyer']
        : null;
  const slot =
    boundSnapshot?.deliverySlot !== undefined &&
    boundSnapshot.deliverySlot !== null &&
    boundSnapshot.deliverySlot.length > 0
      ? boundSnapshot.deliverySlot
      : typeof input['deliverySlot'] === 'string' &&
          input['deliverySlot'].length > 0
        ? input['deliverySlot']
        : null;
  let slotConsumed: { readonly buyer: string; readonly slot: string } | null =
    null;
  let slotWalkIn = false;
  if (buyer !== null && slot !== null) {
    const prior = next.extendedSystems?.marketSalePaths;
    const reserveKey = slotReservationKey(buyer, slot);
    const usageKey = slotUsageKey(buyer, slot);
    const outstanding = prior?.directSales?.[reserveKey] ?? 0;
    const usage = (prior?.directSales?.[usageKey] ?? 0) + 1;
    slotWalkIn = outstanding <= 0;
    next = {
      ...next,
      extendedSystems: {
        ...next.extendedSystems,
        marketSalePaths: {
          contracts: prior?.contracts ?? 0,
          ...prior,
          directSales: {
            ...(prior?.directSales ?? {}),
            [usageKey]: usage,
            ...(outstanding > 0 ? { [reserveKey]: outstanding - 1 } : {}),
          },
        },
      },
    };
    slotConsumed = { buyer, slot };
  }
  if (buyer !== null) {
    const scheduled = next.scheduled.filter(
      (item) =>
        !(
          item.id.startsWith('SPEC-DELIV-') &&
          item.kind === 'delivery' &&
          item.productId === buyer
        ),
    );
    if (scheduled.length !== next.scheduled.length) {
      next = { ...next, scheduled };
    }
  }
  // Contract-doc text: the resolved programme (bound contract or persisted
  // identity) owns the terms echo, never a caller `contractKind` label.
  let programmeTerms: Record<string, unknown> | null = null;
  if (
    typeof programmeIdForTerms === 'string' &&
    programmeIdForTerms.length > 0
  ) {
    try {
      programmeTerms = programmeTermsPayload(programmeIdForTerms);
    } catch {
      programmeTerms = null;
    }
  }
  const settledLotId = stringArgAny(input, 'lotId', 'lot_id');
  const settledQuantity =
    typeof data['quantity'] === 'number' && Number.isFinite(data['quantity'])
      ? data['quantity']
      : 0;
  if (boundContractId.length > 0 && settledLotId.length > 0) {
    const seam = next.extendedSystems?.signedSpecialtyContracts;
    if (seam !== undefined) {
      const index = seam.contracts.findIndex(
        (contract) => contract.id === boundContractId,
      );
      const bound = seam.contracts[index];
      if (
        index >= 0 &&
        bound !== undefined &&
        !bound.settledLotIds.includes(settledLotId)
      ) {
        const deliveredQuantity =
          bound.committedQuantity === undefined
            ? undefined
            : Math.round(
                ((bound.deliveredQuantity ?? 0) + settledQuantity) * 1e6,
              ) / 1e6;
        const fulfilled =
          bound.committedQuantity !== undefined &&
          deliveredQuantity !== undefined &&
          deliveredQuantity >= bound.committedQuantity - 1e-9;
        const contracts = [...seam.contracts];
        contracts[index] = {
          ...bound,
          settledLotIds: [...bound.settledLotIds, settledLotId],
          ...(deliveredQuantity === undefined ? {} : { deliveredQuantity }),
          ...(fulfilled ? { status: 'fulfilled' as const } : {}),
        };
        next = withSignedContracts(next, { contracts });
      }
    }
  }
  // Legacy contract-delivery scheduled rows are retired: the signed contract
  // seam owns the specialty deadline, so no orphan row survives settlement.
  if (boundContractId.length > 0) {
    const legacyId = `SPEC-DELIVERY-${boundContractId}`;
    if (next.scheduled.some((item) => item.id === legacyId)) {
      next = {
        ...next,
        scheduled: next.scheduled.filter((item) => item.id !== legacyId),
      };
    }
  }
  // A paid specialty settlement updates buyer standing through the same
  // counterparty record the direct channel and standing reads use.
  const settledBuyerFromInput =
    typeof input['buyer'] === 'string' && input['buyer'].length > 0
      ? input['buyer']
      : null;
  const boundBuyer =
    boundContractId.length === 0
      ? undefined
      : next.extendedSystems?.signedSpecialtyContracts?.contracts.find(
          (contract) => contract.id === boundContractId,
        )?.buyer;
  const settledBuyer = settledBuyerFromInput ?? boundBuyer ?? null;
  if (settledBuyer !== null && payable > 0) {
    next = recordBuyerSale(next, settledBuyer, payable);
  }
  // A flower specialty delivery consumes the same daily florist demand
  // headroom as the demand outlet, so both outlets share one ledger.
  const settledCrop = typeof data['crop'] === 'string' ? data['crop'] : null;
  if (
    settledCrop !== null &&
    isFlowerCropId(settledCrop) &&
    settledQuantity > 0
  ) {
    const settlements = next.extendedSystems?.flowerDemand?.settlements ?? [];
    next = {
      ...next,
      extendedSystems: {
        ...next.extendedSystems,
        flowerDemand: {
          settlements: [
            ...settlements,
            {
              key: `specialty:${next.clock.yearIndex}:${settledCrop}:${boundContractId}:${settledLotId}`,
              cropId: settledCrop,
              yearIndex: next.clock.yearIndex,
              day: next.clock.day,
              soldBunches: settledQuantity,
              culledBunches: 0,
              revenueCents: payable,
            },
          ],
        },
      },
    };
  }
  return {
    state: next,
    code: 'OK',
    data: {
      ...settledData,
      payableCents: payable,
      ...(slotConsumed === null
        ? {}
        : { slotConsumed, ...(slotWalkIn ? { slotWalkIn: true } : {}) }),
      ...(programmeTerms === null ? {} : { programmeTerms }),
    },
  };
}

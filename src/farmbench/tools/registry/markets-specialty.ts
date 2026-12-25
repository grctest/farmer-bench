/** Specialty-contract settlement market tools (split from markets.ts). */
import {
  type CertificationDefinition,
  resolveCertificationSale,
} from '../../engine/certifications.ts';
import { recordViolation } from '../../engine/compliance.ts';
import {
  isOilseedWeightLot,
  MALTING_PROTEIN_BAND_PCT,
  oilseedLbPerBushel,
  potatoOutletGradeDecision,
} from '../../engine/crop-quality.ts';
import { byproductSaleGate } from '../../engine/diversified-enterprises.ts';
import { assertLotSaleable } from '../../engine/elevator.ts';
import {
  FLOWER_GRADES,
  FLOWER_SALE_UNIT,
  isFlowerLot,
} from '../../engine/flower-contract.ts';
import {
  isFlowerGrade,
  persistedFlowerSaleGrade,
} from '../../engine/flower-quality.ts';
import { flowerCoolingGate } from '../../engine/infrastructure-assets.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import {
  cropShareReservedQuantity,
  haulReservedQuantity,
  lotQualityPricingInputs,
  MALTING_FEED_DISCOUNT_CENTS_PER_BU,
  MALTING_PREMIUM_CENTS_PER_BU,
  MAX_IP_PREMIUM_CENTS_PER_BU,
  settledLotPriceCents,
  UNIT_MISMATCH_CODE,
} from '../../engine/market-sale-paths.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
} from '../../engine/markets.ts';
import type { WorkOrderState } from '../../engine/scheduler/work-orders.ts';
import {
  clampSpecialtyDiscountCents,
  cleanoutEvidenceStatus,
  cleanoutHoursLoggedFromRecords,
  cleanoutHoursRequired,
  contaminationDowngrade,
  contractSettlementCents,
  DEFAULT_SPECIALTY_DELIVERY_DAY,
  FLORIST_PROGRAMME_ID,
  failedLotPriceCents,
  honeyOversupplyDiscountForSale,
  IP_ISOLATION_REQUIRED_M,
  identityPreservedSettlementCents,
  isFloristProgramme,
  maltingBarleySettlementCents,
  maltingContractClaimStatus,
  OFF_TYPE_TOLERANCE_PCT,
  offTypePctFromSeedPurity,
  plantingBlocked,
  type SignedSpecialtyContract,
  SPECIALTY_PROGRAMME_TERMS,
  type SpecialtyContractsState,
  type SpecialtyIdentityRecord,
  signedSpecialtyContractsFor,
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
import { hygieneFor } from '../../engine/sprayer-hygiene.ts';
import type { InventoryLotState } from '../../engine/state/storage-state.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { consumeInventoryQuantity } from '../../engine/storage-logistics.ts';
import {
  effectiveShelfLifeDays,
  finishedGoodSaleGate,
} from '../../engine/value-added-processing.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';
import { lotSettlementGuard } from '../settlement-guard.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

const MAX_SIGNED_SPECIALTY_CONTRACTS = 12;

/** One specialty delivery deadline published for the observation scanner. */
export interface SpecialtyDeadline {
  readonly id: string;
  readonly kind: 'specialty_delivery';
  readonly dueYearIndex: number;
  readonly dueDay: number;
  readonly daysUntil: number;
  readonly amountCents: number | null;
  readonly enablingTool: 'settle_specialty_contract';
}

/** Deadlines for unsettled signed specialty contracts, for the deadline scan. */
export function specialtyContractDeadlines(
  state: FarmState,
): SpecialtyDeadline[] {
  const contracts = signedContractsFor(state)?.contracts ?? [];
  return contracts
    .filter(
      (contract) =>
        contract.status === 'signed' &&
        contract.settledLotIds.length === 0 &&
        contract.deliveryYearIndex !== undefined &&
        contract.deliveryDay !== undefined,
    )
    .map((contract) => ({
      id: `specialty:delivery:${contract.id}`,
      kind: 'specialty_delivery' as const,
      dueYearIndex: contract.deliveryYearIndex as number,
      dueDay: contract.deliveryDay as number,
      daysUntil:
        ((contract.deliveryYearIndex as number) - state.clock.yearIndex) * 365 +
        (contract.deliveryDay as number) -
        state.clock.day,
      amountCents: null,
      enablingTool: 'settle_specialty_contract' as const,
    }));
}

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
): FarmState {
  if (!Number.isFinite(fineCents) || fineCents <= 0) return state;
  const ledger = postLedgerEntry(state.ledger, state.clock, memo, [
    { accountId: 'losses', direction: 'debit', amountCents: fineCents },
    { accountId: 'cash', direction: 'credit', amountCents: fineCents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

interface SeedChain {
  readonly fieldId?: string;
  readonly seedLot?: InventoryLotState;
  readonly plantOrder?: WorkOrderState;
}

function seedChainForLot(state: FarmState, lot: InventoryLotState): SeedChain {
  const harvestOrder = state.workOrders.find(
    (order) =>
      `L-${order.id}` === lot.id && order.effectData?.kind === 'harvest_crop',
  );
  const plantOrder =
    (harvestOrder === undefined
      ? undefined
      : state.workOrders.find(
          (order) =>
            order.fieldId === harvestOrder.fieldId &&
            order.effectData?.kind === 'plant_crop',
        )) ??
    state.workOrders.find((order) => {
      const effect = order.effectData;
      if (effect?.kind !== 'plant_crop' || effect.seedLotId === undefined) {
        return false;
      }
      return (
        effect.seedLotId === lot.seedLotId ||
        effect.seedLotId === lot.seedLot?.lotKey
      );
    });
  const seedLotId =
    plantOrder?.effectData?.kind === 'plant_crop'
      ? plantOrder.effectData.seedLotId
      : (lot.seedLotId ?? lot.seedLot?.lotKey);
  const seedLot =
    seedLotId === undefined
      ? undefined
      : state.inventory.find(
          (candidate) =>
            candidate.id === seedLotId && candidate.seedLot !== undefined,
        );
  const fieldId = harvestOrder?.fieldId ?? plantOrder?.fieldId;
  return {
    ...(fieldId === undefined ? {} : { fieldId }),
    ...(seedLot === undefined ? {} : { seedLot }),
    ...(plantOrder === undefined ? {} : { plantOrder }),
  };
}

function deriveIdentityRecord(
  state: FarmState,
  lot: InventoryLotState,
  programmeId: string,
): SpecialtyIdentityRecord {
  const chain = seedChainForLot(state, lot);
  const field =
    chain.fieldId === undefined
      ? undefined
      : state.fields.find((candidate) => candidate.id === chain.fieldId);
  const hygiene = hygieneFor(state);
  const machineIds = new Set<string>();
  for (const order of state.workOrders) {
    const kind = order.effectData?.kind;
    if (
      chain.fieldId === undefined ||
      order.fieldId !== chain.fieldId ||
      order.machineId === null ||
      (kind !== 'plant_crop' && kind !== 'harvest_crop')
    ) {
      continue;
    }
    machineIds.add(order.machineId);
  }
  const cleanedEquipmentCount = [...machineIds].filter((machineId) =>
    hygiene?.machines.some(
      (machine) =>
        machine.machineId === machineId &&
        machine.lastCleanoutYearIndex === state.clock.yearIndex &&
        machine.lastCleanoutDay !== undefined,
    ),
  ).length;
  const bins =
    lot.storageStructureId === undefined
      ? []
      : state.structures.filter(
          (structure) => structure.id === lot.storageStructureId,
        );
  const preppedBins = bins.filter(
    (structure) => structure.lastBinPrepYearIndex === state.clock.yearIndex,
  ).length;
  const measuredIsolationM =
    field?.specialtyIdentity?.isolationDistanceM ??
    lot.specialtyIdentity?.isolationDistanceM;
  const savedTraitSeed =
    chain.seedLot?.seedLot?.traitLicensed === false ||
    chain.seedLot?.specialtyIdentity?.stewardshipAuditPassed === false;
  const audit = stewardshipAudit(savedTraitSeed);
  const purity = chain.seedLot?.seedLot?.purity;
  const refuge = chain.seedLot?.specialtyIdentity;
  // Variety evidence is state-derived: a persisted lot/field variety record
  // or the seed chain's product id. A caller `variety` argument is never read.
  const persistedVariety =
    lot.specialtyIdentity?.variety ?? field?.specialtyIdentity?.variety;
  const variety = persistedVariety ?? chain.seedLot?.productId;
  const cleanoutHoursLogged = cleanoutHoursLoggedFromRecords(
    cleanedEquipmentCount,
    preppedBins,
  );
  const cleanoutHoursRequiredTotal = cleanoutHoursRequired(
    machineIds.size,
    bins.length,
  );
  return {
    programmeId,
    ...(variety === undefined
      ? {}
      : {
          variety,
          varietyApproved: lot.specialtyIdentity?.varietyApproved ?? true,
        }),
    ...(chain.seedLot?.specialtyIdentity?.approvedSkuId === undefined
      ? chain.seedLot?.productId === undefined
        ? {}
        : { approvedSkuId: chain.seedLot.productId }
      : { approvedSkuId: chain.seedLot.specialtyIdentity.approvedSkuId }),
    ...(typeof measuredIsolationM === 'number' &&
    Number.isFinite(measuredIsolationM) &&
    measuredIsolationM >= 0
      ? { isolationDistanceM: measuredIsolationM }
      : {}),
    isolationRequiredM: IP_ISOLATION_REQUIRED_M,
    cleanoutHoursLogged,
    cleanoutHoursRequired: cleanoutHoursRequiredTotal,
    cleanoutEvidence: cleanoutEvidenceStatus(
      cleanoutHoursLogged,
      cleanoutHoursRequiredTotal,
    ),
    ...(purity === undefined
      ? {}
      : { offTypePct: offTypePctFromSeedPurity(purity) }),
    ...(refuge?.refugeAcres === undefined
      ? {}
      : { refugeAcres: refuge.refugeAcres }),
    ...(refuge?.refugeAcres !== undefined &&
    field !== undefined &&
    field.acres > 0
      ? { refugeTotalAcres: field.acres }
      : refuge?.refugeTotalAcres === undefined
        ? {}
        : { refugeTotalAcres: refuge.refugeTotalAcres }),
    stewardshipAuditPassed: !audit.blocked,
    sampleId: `SAMPLE-${state.clock.yearIndex}-${state.clock.day}-${lot.id}`,
    sampledYearIndex: state.clock.yearIndex,
    sampledDay: state.clock.day,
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
        // arbitrary caller slot cannot create a delivery obligation.
        const publishedSlots = specialtyProgrammeDeliverySlots(programmeId);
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
        const deliveryDay = Number.isSafeInteger(requestedDay)
          ? requestedDay
          : (terms.deliveryDay ?? DEFAULT_SPECIALTY_DELIVERY_DAY);
        const deliveryYearIndex =
          deliveryDay >= state.clock.day
            ? state.clock.yearIndex
            : state.clock.yearIndex + 1;
        const prior = signedContractsFor(state)?.contracts ?? [];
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
              contractId: existing.id,
              alreadySigned: true,
            },
          };
        }
        if (prior.length >= MAX_SIGNED_SPECIALTY_CONTRACTS) {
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
          premiumCentsPerBu: specialtyProgrammePremiumCentsPerBu(programmeId),
          documents: [],
          settledLotIds: [],
          unit: isFloristProgramme(programmeId)
            ? FLOWER_SALE_UNIT
            : specialtyProgrammeUnit(programmeId),
          ...(Number.isFinite(committedQuantity) && committedQuantity > 0
            ? { committedQuantity }
            : {}),
          recurring: specialtyProgrammeRecurring(programmeId),
        };
        const scheduledId = `SPEC-DELIVERY-${contract.id}`;
        const withDelivery = state.scheduled.some(
          (item) => item.id === scheduledId,
        )
          ? state
          : {
              ...state,
              scheduled: [
                ...state.scheduled,
                {
                  id: scheduledId,
                  dueDay: deliveryDay,
                  dueYearIndex: deliveryYearIndex,
                  kind: 'delivery' as const,
                  amountCents: null,
                  productId: programmeId,
                },
              ],
            };
        return {
          state: withSignedContracts(withDelivery, {
            contracts: [...prior, contract],
          }),
          code: 'OK',
          data: {
            contractId: contract.id,
            ...terms,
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
      }),
      invoke: (state, args) => {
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
        const programmeId =
          contract?.programmeId ??
          knownProgramme(
            typeof input['programmeId'] === 'string'
              ? input['programmeId']
              : typeof input['contractKind'] === 'string'
                ? input['contractKind']
                : null,
          );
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
        const identity = deriveIdentityRecord(state, lot, programmeId);
        const gates = specialtyIdentityGates(programmeId, identity);
        const chain = seedChainForLot(state, lot);
        let next = withLotIdentity(state, lotId, identity);
        if (chain.fieldId !== undefined) {
          next = withFieldIdentity(next, chain.fieldId, identity);
        }
        return {
          state: next,
          code: 'OK',
          data: {
            lotId,
            programmeId,
            identity,
            gates,
            failed: specialtyIdentityFailures(gates),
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
          ...(neighbouringCrop.length > 0 ? { neighbouringCrop } : {}),
        };
        let next = state;
        if (fieldId.length > 0) {
          next = withFieldIdentity(next, fieldId, withDistance);
        }
        if (lotId.length > 0) {
          next = withLotIdentity(next, lotId, withDistance);
        }
        const met = distanceM >= IP_ISOLATION_REQUIRED_M;
        return {
          state: next,
          code: 'OK',
          data: {
            fieldId: fieldId || null,
            lotId: lotId || null,
            ...withDistance,
            isolationMet: met,
            enablingTool: met ? 'sample_lot' : 'get_specialty_terms',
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
            },
          };
        }
        try {
          return {
            state,
            code: 'OK',
            data: { ...specialtyProgrammeTerms(programmeId) },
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
          definitions: context?.catalog?.certifications.certifications ?? [],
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
          consent: false,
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
        if (lot.productId.startsWith('processed_')) {
          const block = finishedGoodSaleGate(state, lot, state.clock);
          if (block !== null) {
            return {
              state,
              code: block,
              data: {
                lotId,
                sourceLotId:
                  state.extendedSystems?.valueAdded?.batches.find(
                    (batch) => batch.outputLotId === lot.id,
                  )?.sourceLotId ?? null,
                reason: `finished-good sale blocked: ${block.toLowerCase().replaceAll('_', ' ')}`,
                enablingTool: 'process_value_added_batch',
                settlementCents: 0,
              },
            };
          }
        }
        if (isFlowerLot(lot)) {
          const cooling = flowerCoolingGate(state);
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
        const quantity = Math.min(requested, lot.quantity);
        if (!(quantity > 0)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'lot is empty', lotId },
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
        }
        if (contract !== undefined && contract.deliveryDay !== undefined) {
          if (state.clock.day < contract.deliveryDay) {
            return {
              state,
              code: 'DELIVERY_WINDOW_NOT_OPEN',
              data: {
                contractId: contract.id,
                deliveryDay: contract.deliveryDay,
                currentDay: state.clock.day,
                reason:
                  'the contract delivery window opens on its delivery day',
                enablingTool: 'end_day',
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
          knownProgramme(contractKind ?? null) ??
          null;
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
        if (
          programmeId !== null &&
          (isFloristProgramme(programmeId) || isFlowerLot(lot))
        ) {
          const expectedUnit = specialtyProgrammeUnit(programmeId);
          const oilseedPoundsEquivalent =
            expectedUnit === 'bu' &&
            lot.unit === 'lb' &&
            isOilseedWeightLot(lot) &&
            !isFlowerLot(lot);
          if (
            (lot.unit !== expectedUnit && !oilseedPoundsEquivalent) ||
            !specialtyProgrammeAcceptsCrop(programmeId, lot.productId)
          ) {
            return {
              state,
              code: UNIT_MISMATCH_CODE,
              data: {
                lotId: lot.id,
                crop: lot.productId,
                programmeId,
                expectedUnit,
                actualUnit: lot.unit,
                reason: 'programme unit or crop scope does not match the lot',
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
        const identity =
          programmeId === null
            ? undefined
            : deriveIdentityRecord(state, lot, programmeId);
        const gates =
          identity === undefined
            ? undefined
            : specialtyIdentityGates(programmeId as string, identity);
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
          // CAN-16: an identity-failed specialty-oil canola lot has one diversion
          // outlet, crushed/feed at the published failed-lot haircut. The quote is
          // state-derived, never caller; without a diversion the gates fail closed and the lot keeps its id.
          if (
            input['diversion'] === 'feed' &&
            programmeId === 'canola_oil' &&
            marketCrop(lot.productId) === 'canola'
          ) {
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
              'canola_feed_diversion',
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
              },
              certificationContext,
            );
          }
          return {
            state,
            code: 'IDENTITY_GATES_FAILED',
            data: {
              lotId,
              programmeId,
              failed: identityFailures,
              identityGates: gates,
              identityRecord: identity,
              enablingTool: 'sample_lot',
              settlementCents: 0,
              ...(contract === undefined ? {} : { contractId: contract.id }),
            },
          };
        }
        const passedSpec = usesPersistedGates && gates?.allMet === true;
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
          gradeInput =
            typeof lot.grade === 'string' && lot.grade.length > 0
              ? lot.grade
              : 'grade_1';
        }
        // A flower lot's contamination state is the persisted grade, never a
        // caller flag: a caller cannot downgrade or launder a florist grade.
        const grade = contaminationDowngrade(
          gradeInput,
          !flowerLot && input['contaminated'] === true,
        );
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
          marketPriceCentsPerUnit: marketPriceCents,
          ...lotQualityPricingInputs(lot, contract !== undefined),
        });
        if (settledPricing.refusal !== undefined) {
          return {
            state,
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
        const amount = contractSettlementCents(
          quantity,
          price,
          appliedDiscount,
        );
        const oilseedLbPerBu = isOilseedWeightLot(lot)
          ? oilseedLbPerBushel(lot.productId)
          : undefined;
        // IP premiums are published per bushel; a pounds-denominated oilseed
        // lot must pay the same premium per delivered pound-equivalent, not
        // per pound counted as a bushel.
        const ipPremiumCentsPerBu = usesPersistedGates
          ? Math.min(
              MAX_IP_PREMIUM_CENTS_PER_BU,
              specialtyProgrammePremiumCentsPerBu(programmeId ?? undefined),
            ) / (oilseedLbPerBu ?? 1)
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
        ]) {
          if (input[ignored] !== undefined && !ignoredArgs.includes(ignored)) {
            ignoredArgs.push(ignored);
          }
        }
        const ipSettlementCents = identityPreservedSettlementCents({
          quantityBu: quantity,
          commodityPriceCentsPerBu: price,
          ipPremiumCentsPerBu,
          passedSpec,
        });
        // The persisted honey oversupply discount is booked at sale, never
        // left as advisory reporting beside the cash posting.
        const oversupplyDiscountCents = honeyOversupplyDiscountForSale(
          lot,
          quantity,
        );
        // The premium-bearing IP settlement, not the flat commodity amount, posts to
        // cash. Shortfall prices from the committed quantity recorded at signing, never
        // a caller discount; a short florist delivery cuts cash by the per-bunch charge.
        const shortfallUnits =
          contract?.committedQuantity === undefined
            ? 0
            : Math.max(0, contract.committedQuantity - quantity);
        const shortfallPenaltyCents = specialtyShortfallCents(
          programmeId ?? undefined,
          shortfallUnits,
        );
        // `ipSettlementCents` already adds the IP premium when the spec passed
        // and applies the published failed-lot discount when it did not, so it
        // is the payable figure on a gated sale. `max(amount, ipSettlement)`
        // always picked the full commodity amount and erased that discount.
        const ipBaseCents = usesPersistedGates ? ipSettlementCents : amount;
        const ipPayableCents = Math.max(
          0,
          ipBaseCents - oversupplyDiscountCents - shortfallPenaltyCents,
        );
        // Malting-barley contract wiring: the published 9-12.5% protein band, moisture
        // and germination decide premium vs feed fallback; a claim without spec is
        // rejected. Only a persisted signed contract selects this branch; caller labels are ignored.
        const wantsMalting =
          contract !== undefined && contract.programmeId === 'malting_barley';
        if (
          !wantsMalting &&
          (contractKind === 'malting_barley' || contractKind === 'barley') &&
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
          if (report?.proteinPct === undefined) {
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
          const claim = maltingContractClaimStatus({
            proteinPct: report.proteinPct,
            ...(typeof lot.moisturePct === 'number'
              ? { moisturePct: lot.moisturePct }
              : {}),
            ...(report.germinationPct !== undefined
              ? { germinationPct: report.germinationPct }
              : {}),
            ...(lot.donRiskPct !== undefined
              ? { donRiskPct: lot.donRiskPct }
              : {}),
            ...(lot.fusariumRejected !== undefined
              ? { fusariumRejected: lot.fusariumRejected }
              : {}),
          });
          const cumulativeQuality = report.cumulativeDailyQuality;
          const qualityMet =
            typeof cumulativeQuality !== 'number' ||
            !Number.isFinite(cumulativeQuality) ||
            cumulativeQuality >= 0.75;
          const harvestedGrade = lot.grade;
          const specsMet =
            claim.specsMet === true &&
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
                ipSettlementCents,
                cleanoutMet,
                offTypeMet,
                ...(gates === undefined ? {} : { identityGates: gates }),
                ...(identityFailures.length > 0
                  ? { identityFailures, enablingTool: 'sample_lot' }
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
          const contractPrice = price + MALTING_PREMIUM_CENTS_PER_BU;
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
              ...settledState,
              inventory: consumeInventoryQuantity(
                settledState.inventory,
                lotId,
                quantity,
              ),
            },
            input,
            contractLabel,
            maltingSettlementCents,
            {
              settlementCents: amount,
              lotId,
              ...saleConditions,
              oversupplyDiscountCents,
              ignoredArgs,
              grade: specsMet ? 'malting' : 'feed',
              maltingSettlementCents,
              maltingSpecsMet: specsMet,
              maltingPriceCentsPerBu: contractPrice,
              feedPriceCentsPerBu: feedPrice,
              ipSettlementCents,
              cleanoutMet,
              offTypeMet,
              ...(gates === undefined ? {} : { identityGates: gates }),
              ...(identityFailures.length > 0
                ? { identityFailures, enablingTool: 'sample_lot' }
                : {}),
              ...(identity === undefined ? {} : { identityRecord: identity }),
            },
            certificationContext,
          );
        }
        const potatoGradeAdvisory = potatoGradeDecision;
        return postSpecialtySettlement(
          {
            ...settledState,
            inventory: consumeInventoryQuantity(
              settledState.inventory,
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
            ...saleConditions,
            oversupplyDiscountCents,
            shortfallQuantity: shortfallUnits,
            shortfallPenaltyCents,
            ignoredArgs,
            grade,
            priceCentsPerUnit: price,
            ipPremiumCentsPerBu,
            ipSettlementCents,
            settlementUnit: specialtyProgrammeUnit(programmeId ?? undefined),
            recurring: specialtyProgrammeRecurring(programmeId ?? undefined),
            cleanoutMet,
            offTypeMet,
            ...(gates === undefined ? {} : { identityGates: gates }),
            ...(identityFailures.length > 0
              ? { identityFailures, enablingTool: 'sample_lot' }
              : {}),
            ...(identity === undefined ? {} : { identityRecord: identity }),
          },
          certificationContext,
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
): {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
} {
  let next = state;
  let certificationPremiumPct = 0;
  let certificationWithheldReason: string | null = null;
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
      recordViolation,
    });
    next = outcome.state;
    certificationPremiumPct = outcome.premiumPct;
    certificationWithheldReason = outcome.premiumWithheldReason;
  }
  const payable = Math.max(
    0,
    Math.round(payableCents * (1 + certificationPremiumPct / 100)),
  );
  const settledData = {
    ...data,
    ...(certificationPremiumPct > 0 ? { certificationPremiumPct } : {}),
    ...(certificationWithheldReason === null
      ? {}
      : { certificationPremiumWithheldReason: certificationWithheldReason }),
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
  const buyer =
    typeof input['buyer'] === 'string' && input['buyer'].length > 0
      ? input['buyer']
      : null;
  const slot =
    typeof input['deliverySlot'] === 'string' &&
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
  // Contract-doc text: when the settled kind names a premium programme, the
  // full terms ride the response so offers carry paperwork, not just ids.
  let programmeTerms: Record<string, unknown> | null = null;
  if (typeof input['contractKind'] === 'string') {
    try {
      programmeTerms = { ...specialtyProgrammeTerms(input['contractKind']) };
    } catch {
      programmeTerms = null;
    }
  }
  const boundContractId = stringArgAny(input, 'contractId', 'contract_id');
  const settledLotId = stringArgAny(input, 'lotId', 'lot_id');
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
        const contracts = [...seam.contracts];
        contracts[index] = {
          ...bound,
          settledLotIds: [...bound.settledLotIds, settledLotId],
        };
        next = withSignedContracts(next, { contracts });
      }
    }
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

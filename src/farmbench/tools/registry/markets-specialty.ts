/** Specialty-contract settlement market tools (split from markets.ts). */
import {
  cleanoutComplete,
  contaminationDowngrade,
  contractSettlementCents,
  identityPreservedSettlementCents,
  maltingBarleySettlementCents,
  maltingContractClaimStatus,
  offTypeToleranceMet,
} from '../../engine/specialty-contracts.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

export const specialtyMarketToolEntries: readonly OrderedToolDefinition[] = [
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
        // Malting-barley contract wiring: the published 9-12.5% protein band,
        // moisture and germination decide premium vs feed fallback; a claim
        // without spec is rejected instead of paid as malting.
        const contractKind =
          typeof input.contractKind === 'string'
            ? (input.contractKind as string)
            : typeof input.crop === 'string'
              ? (input.crop as string)
              : undefined;
        const wantsMalting =
          contractKind === 'malting_barley' ||
          contractKind === 'barley' ||
          input.malting === true;
        if (wantsMalting) {
          const claim = maltingContractClaimStatus({
            ...(typeof input.proteinPct === 'number'
              ? { proteinPct: input.proteinPct as number }
              : {}),
            ...(typeof input.moisturePct === 'number'
              ? { moisturePct: input.moisturePct as number }
              : {}),
            ...(typeof input.germinationPct === 'number'
              ? { germinationPct: input.germinationPct as number }
              : {}),
          });
          if (claim.missingSpec) {
            return {
              state,
              code: 'MALTING_SPEC_REQUIRED',
              data: {
                reason: claim.reason,
                settlementCents: 0,
                grade,
                ipSettlementCents,
                cleanoutMet,
                offTypeMet,
              },
            };
          }
          const feedPrice =
            typeof input.feedPriceCentsPerBu === 'number' &&
            Number.isFinite(input.feedPriceCentsPerBu)
              ? (input.feedPriceCentsPerBu as number)
              : price;
          const maltingSettlementCents = maltingBarleySettlementCents({
            quantity,
            contractPriceCents:
              typeof input.maltingPriceCentsPerBu === 'number' &&
              Number.isFinite(input.maltingPriceCentsPerBu)
                ? (input.maltingPriceCentsPerBu as number)
                : price,
            feedPriceCents: feedPrice,
            discountCents: numberArg(input, 'discountCents', 0),
            specsMet: claim.specsMet === true,
          });
          return {
            state,
            code: 'OK',
            data: {
              settlementCents: amount,
              grade: claim.specsMet === true ? 'malting' : 'feed',
              maltingSettlementCents,
              maltingSpecsMet: claim.specsMet,
              ipSettlementCents,
              cleanoutMet,
              offTypeMet,
            },
          };
        }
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
];

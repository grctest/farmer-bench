/** Defines direct/CSA sale, contract-appeal and market-standing tools. */
import { errorMessage } from '../../core/errors.ts';

import { rngPhaseCoordinate, uniform } from '../../core/rng.ts';
import {
  buyerStandingBlock,
  getBuyerStanding,
  recordBuyerSale,
} from '../../engine/buyer-standing.ts';
import {
  activeCertifications,
  type CertificationDefinition,
  resolveCertificationSale,
} from '../../engine/certifications.ts';
import { recordViolation } from '../../engine/compliance.ts';
import { contractReviewBlock } from '../../engine/consultation.ts';
import {
  acceptCustomJob,
  quoteCustomJob,
} from '../../engine/custom-job-market.ts';
import {
  channelPremiumPct,
  clampStanding,
  directCapacityRemaining,
  directDeliveryOutcome,
  directLabourCostCents,
  directSalePriceCents,
  directStandingDelta,
} from '../../engine/direct-channels.ts';
import { byproductSaleGate } from '../../engine/diversified-enterprises.ts';
import {
  effectiveGradeForLot,
  mycotoxinRiskIndex,
  SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
} from '../../engine/drying.ts';
import { assertLotSaleable } from '../../engine/elevator.ts';
import {
  apiarySaleBlocked,
  honeyResidueViolationActive,
} from '../../engine/food-safety.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleGuard } from '../../engine/lender.ts';
import { settledLotPriceCents } from '../../engine/market-sale-paths.ts';
import {
  appealEvidenceSatisfied,
  clearBuyerDefaultMarkers,
  restoreDefaultReputation,
} from '../../engine/marketing-contracts.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
  sellSpotLot,
} from '../../engine/markets.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  finishedGoodPriceCentsPerKg,
  finishedGoodSaleGate,
} from '../../engine/value-added-processing.ts';
import {
  sellLivestockProduct,
  speciesForLivestockProduct,
} from '../livestock/registry-livestock.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';
import { FINISHED_GOOD_PRICE_ARGS } from './markets.ts';

/** Clears the residual violation count left by a reversed buyer default. */
function clearReputationViolations(state: FarmState, buyer: string): FarmState {
  const record = state.reputation?.counterparties?.[buyer];
  if (record === undefined || record.violations === 0) return state;
  return {
    ...state,
    reputation: {
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        [buyer]: { ...record, violations: 0 },
      },
    },
  };
}

// @lat: [[tool-catalog#Tool catalog#Markets and logistics]]
/** Shared market channels tool entries constant used across market channels calculations. */
export const marketChannelsToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 79,
    tool: {
      name: 'appeal_contract_default',
      domain: 'markets',
      action: 'appeal_default',
      phase: 'M/A/E',
      description:
        'Appeal a blacklist after a forward-contract default. Costs a filing fee and requires an evidence argument backed by recorded default evidence; a granted appeal restores the buyer relationship, reputation and standing.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const buyer = stringArgAny(input, 'buyer', 'buyerId');
        const evidenceKeys = ['evidence', 'evidenceType', 'notes', 'reason'];
        const evidenceValue = evidenceKeys
          .map((alias) => input[alias])
          .find(
            (value) => typeof value === 'string' && value.trim().length > 0,
          );
        const evidence = typeof evidenceValue === 'string' ? evidenceValue : '';
        const prior = state.extendedSystems?.marketSalePaths;
        if (
          prior === undefined ||
          !(prior.blacklistedBuyers ?? []).includes(buyer)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { buyer, reason: 'buyer is not blacklisted' },
          };
        }
        if (!appealEvidenceSatisfied(state, evidence)) {
          return {
            state,
            code: 'APPEAL_DENIED',
            data: {
              buyer,
              reason:
                'an appeal requires an evidence argument corroborated by recorded default evidence',
              evidenceTool: 'file_force_majeure',
            },
          };
        }
        const feeCents = 25_000;
        if (state.finance.cashCents < feeCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: feeCents },
          };
        }
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const draw = uniform(
          seed,
          'events',
          state.clock.day,
          rngPhaseCoordinate(
            state.clock.yearIndex,
            state.clock.phase,
            'contract_appeal',
            buyer,
          ),
          0,
        );
        const granted = true;
        const ignoredArgs = [
          'filed',
          'inspectorSignoff',
          'weatherRecord',
        ].filter((argKey) => typeof input[argKey] === 'boolean');
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Contract-default appeal: ${buyer}`,
          [
            {
              accountId: 'marketing',
              direction: 'debit',
              amountCents: feeCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: feeCents,
            },
          ],
        );
        const standing = prior.counterpartyStanding?.[buyer] ?? 70;
        const nextStanding = clampStanding(
          granted ? standing + 10 : standing - 5,
        );
        const blacklistedBuyers = granted
          ? (prior.blacklistedBuyers ?? []).filter(
              (candidate) => candidate !== buyer,
            )
          : (prior.blacklistedBuyers ?? []);
        // Appeal mirror for the buyer-default cascade: a granted appeal also
        // clears this buyer's buyer_default markers, so the slate is clean on
        // both the seller and buyer sides.
        const contracts = state.market?.contracts ?? [];
        const applications =
          granted && (state.programsState?.applications ?? []).length > 0
            ? clearBuyerDefaultMarkers(
                state.programsState?.applications ?? [],
                contracts,
                buyer,
              )
            : (state.programsState?.applications ?? []);
        const appealed: typeof state = {
          ...state,
          ledger,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          programsState: {
            applications,
            funds: state.programsState?.funds ?? {},
          },
          extendedSystems: {
            ...state.extendedSystems,
            marketSalePaths: {
              ...prior,
              contracts: prior.contracts,
              blacklistedBuyers,
              counterpartyStanding: {
                ...(prior.counterpartyStanding ?? {}),
                [buyer]: nextStanding,
              },
            },
          },
          notices: granted
            ? [
                ...state.notices,
                {
                  id: `NOTICE-APPEAL-GRANTED-${state.clock.yearIndex}-${state.clock.day}-${buyer}`,
                  day: state.clock.day,
                  yearIndex: state.clock.yearIndex,
                  phase: state.clock.phase,
                  code: 'APPEAL_GRANTED',
                  message: `Contract-default appeal granted for ${buyer}; buyer relationship, reputation and standing restored`,
                },
              ]
            : state.notices,
        };
        return {
          state: granted
            ? clearReputationViolations(
                restoreDefaultReputation(appealed, buyer, state.clock),
                buyer,
              )
            : appealed,
          code: 'OK',
          data: {
            buyer,
            feeCents,
            granted,
            standing,
            nextStanding,
            blacklistedBuyers,
            priorReputationViolations:
              state.reputation?.counterparties?.[buyer]?.violations ?? 0,
            evidence,
            reviewDraw: draw,
            ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
          },
        };
      },
    },
  },
  {
    order: 80,
    tool: {
      name: 'get_market_standing',
      domain: 'markets',
      action: 'get_market_standing',
      phase: '*',
      description:
        'Read per-buyer contract standing, blacklist and direct-channel sales.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          defaults: state.extendedSystems?.marketSalePaths?.defaults ?? 0,
          blacklistedBuyers:
            state.extendedSystems?.marketSalePaths?.blacklistedBuyers ?? [],
          counterpartyStanding:
            state.extendedSystems?.marketSalePaths?.counterpartyStanding ?? {},
          directSales:
            state.extendedSystems?.marketSalePaths?.directSales ?? {},
        },
      }),
    },
  },
  {
    order: 78,
    tool: {
      name: 'sell_direct',
      domain: 'markets',
      action: 'sell_direct',
      phase: 'M/A/E',
      description:
        'Sell to a direct/CSA or food-hub channel. Pays a standing-scaled premium over spot but has daily volume limits, packing labour and optional certification requirements; a failed delivery costs standing. Processed_* finished goods are accepted at their provisional product price; caller-supplied prices are ignored.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const channelId = stringArgAny(input, 'channel', 'buyer', 'buyerId');
        const crop = stringArgAny(input, 'crop', 'cropId');
        const saleGate = byproductSaleGate(crop);
        if (!saleGate.sellable) {
          return {
            state,
            code: 'NOT_SELLABLE',
            data: {
              crop,
              reason: saleGate.reason,
              ...(saleGate.enablingTool === undefined
                ? {}
                : { enablingTool: saleGate.enablingTool }),
            },
          };
        }
        const channelBlock = buyerStandingBlock(state, channelId);
        if (channelBlock !== null) {
          return {
            state,
            code: channelBlock.code,
            data: {
              channel: channelId,
              crop,
              enablingTool: channelBlock.enablingTool,
            },
          };
        }
        const reviewBlock = contractReviewBlock(state);
        if (reviewBlock !== null) {
          return {
            state,
            code: reviewBlock.code,
            data: {
              channel: channelId,
              crop,
              enablingTool: reviewBlock.enablingTool,
              reason: reviewBlock.reason,
            },
          };
        }
        const finishedPrice = finishedGoodPriceCentsPerKg(crop);
        // Lien lock: pledged collateral without a recorded release cannot settle.
        const lien = lienSaleGuard(
          state.programsState?.applications ?? [],
          crop,
        );
        if (!lien.allowed) {
          return {
            state,
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: { channel: channelId, crop, reason: lien.reason },
          };
        }
        const channel = context?.catalog?.markets.channels.find(
          (candidate) => candidate.id === channelId,
        );
        if (channel === undefined) {
          return {
            state,
            code: 'UNKNOWN_CHANNEL',
            data: { channel: channelId },
          };
        }
        if (
          channel.channel_type !== 'direct' &&
          channel.channel_type !== 'contract'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              channel: channelId,
              reason: 'channel is not a direct or food-hub sale channel',
            },
          };
        }
        const livestockProduct = speciesForLivestockProduct(crop) !== null;
        if (
          !channel.crop_ids.includes('*') &&
          !channel.crop_ids.includes(crop) &&
          !(livestockProduct && channel.channel_type === 'direct') &&
          !(finishedPrice !== undefined && channel.channel_type === 'direct')
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              channel: channelId,
              crop,
              reason: 'channel does not accept this crop',
            },
          };
        }
        const definitions: readonly CertificationDefinition[] =
          context?.catalog?.certifications.certifications ?? [];
        if (channel.requires_certification !== undefined) {
          const active = activeCertifications(
            state.extendedSystems?.certifications,
            definitions,
            state.clock,
          );
          if (
            !active.some(
              ({ definition }) =>
                definition.id === channel.requires_certification,
            )
          ) {
            return {
              state,
              code: 'CERTIFICATION_REQUIRED',
              data: {
                channel: channelId,
                required: channel.requires_certification,
              },
            };
          }
        }
        const quantity = numberArg(
          input,
          'quantity',
          numberArg(input, 'qty', 0),
        );
        if (!Number.isFinite(quantity) || quantity <= 0) {
          return {
            state,
            code: 'INVALID_SALE',
            data: { quantity },
          };
        }
        const requestedLotId =
          stringArgAny(input, 'lotId', 'lot_id') || undefined;
        const lot = state.inventory.find((candidate) =>
          requestedLotId === undefined
            ? candidate.productId === crop &&
              candidate.quantity > 0 &&
              (livestockProduct || candidate.quantity >= quantity - 1e-9)
            : candidate.id === requestedLotId &&
              candidate.productId === crop &&
              candidate.quantity > 0,
        );
        if (lot === undefined && requestedLotId !== undefined) {
          return {
            state,
            code: 'NO_SUCH_LOT',
            data: { channel: channelId, crop, lotId: requestedLotId, quantity },
          };
        }
        if (lot === undefined) {
          const available = state.inventory
            .filter((candidate) => candidate.productId === crop)
            .reduce((total, candidate) => total + candidate.quantity, 0);
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { crop, quantity, available },
          };
        }
        const moistureSaleGate = assertLotSaleable(
          lot,
          context?.catalog?.grainHandling,
        );
        if (moistureSaleGate !== null) {
          return {
            state,
            code: 'ELEVATOR_REJECTED',
            data: { lotId: lot.id, crop, ...moistureSaleGate },
          };
        }
        // Outlet parity with sell_spot/settle_elevator: a hot or long-held
        // grain lot is downgraded to sample here too, and a persisted DON
        // rejection cannot keep a premium grade through a direct channel.
        const directMycotoxinRisk =
          finishedPrice === undefined
            ? mycotoxinRiskIndex(
                typeof lot.moisturePct === 'number' ? lot.moisturePct : 14,
                20,
                lot.wetHoldingHours ?? 0,
              )
            : 0;
        const directEffectiveGrade =
          finishedPrice === undefined &&
          (lot.fusariumRejected === true ||
            effectiveGradeForLot(lot) === 'sample' ||
            directMycotoxinRisk >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD)
            ? 'sample'
            : lot.grade;
        if (finishedPrice !== undefined) {
          const spoiled = state.extendedSystems?.valueAdded?.batches.some(
            (batch) => batch.outputLotId === lot.id && batch.spoiled,
          );
          if (spoiled === true) {
            return {
              state,
              code: 'EXPIRED_PRODUCT',
              data: {
                crop,
                lotId: lot.id,
                reason: 'finished lot past shelf life',
              },
            };
          }
          const block = finishedGoodSaleGate(state, lot, state.clock);
          if (block !== null) {
            return {
              state,
              code: block,
              data: {
                crop,
                lotId: lot.id,
                reason: `finished-good sale blocked: ${block.toLowerCase().replaceAll('_', ' ')}`,
                enablingTool: 'process_value_added_batch',
              },
            };
          }
        }
        const ignoredArgs = Object.keys(input).filter((key) =>
          FINISHED_GOOD_PRICE_ARGS.has(key),
        );
        const priorSales = state.extendedSystems?.marketSalePaths;
        const sameDay =
          priorSales?.directSalesDay === state.clock.day &&
          priorSales?.directSalesYearIndex === state.clock.yearIndex;
        const directSales = sameDay ? (priorSales?.directSales ?? {}) : {};
        const key = `${channelId}:${crop}`;
        const soldToday = directSales[key] ?? 0;
        const deliveryOutcome = directDeliveryOutcome(
          state,
          channelId,
          quantity,
        );
        const capacity = channel.daily_capacity_units;
        if (
          capacity !== undefined &&
          directCapacityRemaining(capacity, soldToday) < quantity - 1e-9
        ) {
          return {
            state,
            code: 'CAPACITY_EXCEEDED',
            data: {
              channel: channelId,
              crop,
              requested: quantity,
              remaining: directCapacityRemaining(capacity, soldToday),
            },
          };
        }
        const buyerStanding = getBuyerStanding(state, channelId);
        const standing = buyerStanding.score;
        if (livestockProduct) {
          if (apiarySaleBlocked(state, crop)) {
            const residueViolation = honeyResidueViolationActive(state);
            return {
              state,
              code: residueViolation
                ? 'HONEY_RESIDUE_VIOLATION'
                : 'HONEY_WITHDRAWAL_ACTIVE',
              data: {
                channel: channelId,
                crop,
                enablingTool: residueViolation
                  ? 'clear_honey_residue'
                  : 'extract_honey',
              },
            };
          }
          const labourMinutes = channel.labour_minutes_per_unit ?? 0;
          const labourCents = directLabourCostCents(labourMinutes, quantity);
          if (labourCents > state.finance.cashCents) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: { requiredCents: labourCents, labourCents },
            };
          }
          // Reuse the ordinary livestock-product path so quarantine, residue
          // testing, certification and welfare pricing stay identical.
          const sold = sellLivestockProduct(
            state,
            { ...input, product: crop, qty: quantity },
            context,
          );
          if (sold.code !== 'OK') return sold;
          const soldData = sold.data as Record<string, unknown>;
          const baseRevenue =
            typeof soldData['revenueCents'] === 'number'
              ? soldData['revenueCents']
              : 0;
          const premiumPct = channelPremiumPct(channel.price_premium_pct);
          const channelRevenue = Math.round(
            baseRevenue * (1 + premiumPct / 100),
          );
          const adjustment = channelRevenue - baseRevenue;
          let working = sold.state;
          if (adjustment > 0) {
            const ledger = postLedgerEntry(
              working.ledger,
              working.clock,
              `Direct-channel premium: ${channel.name}`,
              [
                {
                  accountId: 'cash',
                  direction: 'debit',
                  amountCents: adjustment,
                },
                {
                  accountId: 'livestock_sales',
                  direction: 'credit',
                  amountCents: adjustment,
                },
              ],
            );
            working = {
              ...working,
              ledger,
              finance: {
                ...working.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              },
            };
          }
          if (labourCents > 0) {
            const ledger = postLedgerEntry(
              working.ledger,
              working.clock,
              `Direct-market labour: ${channel.name}`,
              [
                {
                  accountId: 'labor',
                  direction: 'debit',
                  amountCents: labourCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: labourCents,
                },
              ],
            );
            working = {
              ...working,
              ledger,
              finance: {
                ...working.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              },
            };
          }
          const nextStanding = clampStanding(
            standing +
              directStandingDelta(
                deliveryOutcome.fulfilled,
                deliveryOutcome.deliveredOnTime,
              ),
          );
          working = {
            ...working,
            extendedSystems: {
              ...working.extendedSystems,
              marketSalePaths: {
                contracts:
                  working.extendedSystems?.marketSalePaths?.contracts ?? 0,
                ...working.extendedSystems?.marketSalePaths,
                directSales: {
                  ...directSales,
                  [key]: soldToday + quantity,
                },
                directSalesDay: working.clock.day,
                directSalesYearIndex: working.clock.yearIndex,
                counterpartyStanding: {
                  ...(working.extendedSystems?.marketSalePaths
                    ?.counterpartyStanding ?? {}),
                  [channelId]: nextStanding,
                },
              },
            },
          };
          working = recordBuyerSale(
            working,
            channelId,
            Math.max(0, channelRevenue - labourCents),
          );
          return {
            state: working,
            code: 'OK',
            data: {
              ...soldData,
              channel: channelId,
              crop,
              quantity,
              standing,
              nextStanding,
              labourCents,
              channelPremiumPct: premiumPct,
              grossChannelRevenueCents: channelRevenue,
              revenueCents: channelRevenue - labourCents,
              remainingCapacity:
                capacity === undefined
                  ? null
                  : directCapacityRemaining(capacity, soldToday + quantity),
            },
          };
        }
        const basePrice =
          finishedPrice ??
          (marketPrice(state.market ?? createMarketState(), marketCrop(crop)) ||
            context?.catalog?.crops.crops.find(
              (candidate) => candidate.id === crop,
            )?.base_price?.amount_cents ||
            0);
        if (!(basePrice > 0)) {
          return {
            state,
            code: 'INVALID_SALE',
            data: { crop, reason: 'no reference price available' },
          };
        }
        const preAuditState = state;
        const certificationOutcome = resolveCertificationSale({
          state,
          definitions,
          cropId: crop,
          seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
          clock: state.clock,
          saleUnits: quantity,
          outletRequiresCertification:
            channel.requires_certification !== undefined,
          recordViolation,
        });
        let working = certificationOutcome.state;
        const channelPrice = directSalePriceCents(
          basePrice,
          channelPremiumPct(channel.price_premium_pct),
          standing,
        );
        const settledPrice = settledLotPriceCents({
          quantity: lot.quantity,
          valueCents: lot.valueCents,
          ...(finishedPrice === undefined
            ? { grade: directEffectiveGrade }
            : {}),
          marketPriceCentsPerUnit: channelPrice,
          ...(priorSales?.counterpartyStanding?.[channelId] === undefined
            ? {}
            : { counterpartyScore: standing }),
          deliveryMissPenaltyCents: buyerStanding.deliveryMissPenaltyCents,
        }).priceCentsPerUnit;
        const price = Math.round(
          settledPrice * (1 + certificationOutcome.premiumPct / 100),
        );
        const labourMinutes = channel.labour_minutes_per_unit ?? 0;
        const labourCents = directLabourCostCents(labourMinutes, quantity);
        if (labourCents > working.finance.cashCents) {
          return {
            state: preAuditState,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: labourCents, labourCents },
          };
        }
        try {
          const sale = sellSpotLot(
            working,
            lot.id,
            crop,
            quantity,
            price,
            working.clock,
            0,
            quantity,
            `Direct sale ${channel.name}: ${crop}`,
          );
          working = sale.state;
          if (labourCents > 0) {
            const ledger = postLedgerEntry(
              working.ledger,
              working.clock,
              `Direct-market labour: ${channel.name}`,
              [
                {
                  accountId: 'labor',
                  direction: 'debit',
                  amountCents: labourCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: labourCents,
                },
              ],
            );
            working = {
              ...working,
              ledger,
              finance: {
                ...working.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              },
            };
          }
          const nextStanding = clampStanding(
            standing +
              directStandingDelta(
                deliveryOutcome.fulfilled,
                deliveryOutcome.deliveredOnTime,
              ),
          );
          working = {
            ...working,
            extendedSystems: {
              ...working.extendedSystems,
              marketSalePaths: {
                contracts:
                  working.extendedSystems?.marketSalePaths?.contracts ?? 0,
                ...working.extendedSystems?.marketSalePaths,
                directSales: {
                  ...directSales,
                  [key]: soldToday + quantity,
                },
                directSalesDay: working.clock.day,
                directSalesYearIndex: working.clock.yearIndex,
                counterpartyStanding: {
                  ...(working.extendedSystems?.marketSalePaths
                    ?.counterpartyStanding ?? {}),
                  [channelId]: nextStanding,
                },
              },
            },
          };
          working = recordBuyerSale(working, channelId, sale.revenueCents);
          return {
            state: working,
            code: 'OK',
            data: {
              channel: channelId,
              crop,
              lotId: lot.id,
              quantity,
              priceCentsPerUnit: price,
              basePriceCentsPerUnit: basePrice,
              standing,
              nextStanding,
              labourCents,
              certificationPremiumPct: certificationOutcome.premiumPct,
              certificationFraudCaught: certificationOutcome.fraudCaught,
              ...(certificationOutcome.premiumWithheldReason === null
                ? {}
                : {
                    premiumWithheldReason:
                      certificationOutcome.premiumWithheldReason,
                    recordsIncompleteApplicationIds:
                      certificationOutcome.recordsIncompleteApplicationIds,
                    suspendedApplicationIds:
                      certificationOutcome.suspendedApplicationIds,
                    enablingTool: 'log_certification_record',
                  }),
              revenueCents: sale.revenueCents,
              ...(finishedPrice === undefined ? {} : { ignoredArgs }),
              remainingCapacity:
                capacity === undefined
                  ? null
                  : directCapacityRemaining(capacity, soldToday + quantity),
            },
          };
        } catch (error) {
          return {
            state: preAuditState,
            code: 'INVALID_SALE',
            data: { message: errorMessage(error) },
          };
        }
      },
    },
  },
  {
    order: 78.5,
    tool: {
      name: 'quote_custom_job',
      domain: 'markets',
      action: 'quote_custom_job',
      phase: 'M/A/E',
      description:
        'Quote neighbour-authored custom-work offers with their published rate, units, deadline and licence terms. Pass offerId for one quote or omit it to list every published offer; quoting never settles a job.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const offerId = stringArgAny(input, 'offerId', 'offer_id', 'id');
        return { state, ...quoteCustomJob(state, offerId) };
      },
    },
  },
  {
    order: 78.6,
    tool: {
      name: 'accept_custom_job',
      domain: 'markets',
      action: 'accept_custom_job',
      phase: 'M/A/E',
      description:
        'Accept one published neighbour custom-work offer and settle it at the published terms. Owner hours are derived unconditionally, so an oversized job is refused instead of bypassing the hour conflict; accepting the same offer twice does not pay twice.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const offerId = stringArgAny(input, 'offerId', 'offer_id', 'id');
        return acceptCustomJob(state, offerId, {
          ...(typeof input['hours'] === 'number'
            ? { offFarmHours: input['hours'] }
            : {}),
          ...(typeof input['completed'] === 'boolean'
            ? { completed: input['completed'] }
            : {}),
          ...(typeof input['daysLate'] === 'number'
            ? { daysLate: input['daysLate'] }
            : {}),
        });
      },
    },
  },
];

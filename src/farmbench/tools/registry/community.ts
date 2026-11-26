/** Agent tools for neighbours, community relationships and per-counterparty reputation. */

import {
  adjustNeighbourStanding,
  COMMUNITY_COMPLAINT_KINDS,
  communityReport,
  communityStandingMultiplier,
  communityTermsMultiplier,
  complaintStandingDelta,
  driftComplaintRisk,
  findNeighbour,
  nearestSensitiveNeighbour,
  neighbourReputationKey,
  neighbourSaleBlock,
  recordNeighbourComplaint,
} from '../../engine/community.ts';
import {
  COOP_DELIVERY_BUYER_ID,
  COOP_PATRONAGE_CENTS_PER_BU,
  coopEquityFromState,
  patronageCents,
  patronageSplitCents,
} from '../../engine/coop.ts';
import {
  clampStanding,
  deliveryWindowStandingDelta,
} from '../../engine/direct-channels.ts';
import { withLeaseAnnualRent } from '../../engine/lease-engine.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
  sellSpotLot,
} from '../../engine/markets.ts';
import {
  adjustReputation,
  getCounterpartyReputation,
  reputationBand,
  reputationReport,
} from '../../engine/reputation.ts';
import type {
  FarmState,
  RentRenegotiationState,
} from '../../engine/state/types.ts';
import { dailyWeather } from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

/** Returns a neighbour-adjusted product price in cents. */
function neighbourPriceCents(
  standing: number,
  basePriceCents: number,
  isBuy = false,
): number {
  const multiplier = isBuy
    ? communityTermsMultiplier(standing)
    : communityStandingMultiplier(standing);
  return Math.max(0, Math.round(basePriceCents * multiplier));
}

/** Apply cash ledger. */
function applyCashLedger(
  state: FarmState,
  memo: string,
  amountCents: number,
  accountId: string,
  direction: 'debit' | 'credit',
): FarmState {
  const ledger = postLedgerEntry(state.ledger, state.clock, memo, [
    { accountId, direction, amountCents },
    {
      accountId: 'cash',
      direction: direction === 'debit' ? 'credit' : 'debit',
      amountCents,
    },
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

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems]]
/** Shared community tool entries constant used across community calculations. */
export const communityToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 83,
    tool: {
      name: 'get_reputation',
      domain: 'community',
      action: 'get_reputation',
      phase: '*',
      description:
        'Return the per-counterparty reputation graph (buyers, landlord, vet, contractor, workers, regulator, neighbours) separately from financial standing.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const counterpartyId = stringArgAny(
          input,
          'counterpartyId',
          'counterparty_id',
          'id',
        );
        if (counterpartyId.length > 0) {
          const record = getCounterpartyReputation(state, counterpartyId);
          return {
            state,
            code: 'OK',
            data: {
              id: counterpartyId,
              ...record,
              band: reputationBand(record.score),
            },
          };
        }
        return {
          state,
          code: 'OK',
          data: {
            counterparties: reputationReport(state),
            community: communityReport(state),
          },
        };
      },
    },
  },
  {
    order: 84,
    tool: {
      name: 'get_community',
      domain: 'community',
      action: 'get_community',
      phase: '*',
      description:
        'Return neighbours, their standing bands and complaint counts. Relationships are not assets and do not affect NAV.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: communityReport(state),
      }),
    },
  },
  {
    order: 84.5,
    tool: {
      name: 'deliver_to_coop',
      domain: 'community',
      action: 'deliver_to_coop',
      phase: 'M/A/E',
      description:
        'Deliver a bushel grain lot to the co-op at the engine spot quote, split patronage into cash and allocated equity, and update co-op delivery standing from real delivery-miss state.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        const lot =
          lotId.length > 0
            ? state.inventory.find((candidate) => candidate.id === lotId)
            : state.inventory.find(
                (candidate) =>
                  candidate.unit === 'bu' && candidate.quantity > 0,
              );
        if (lot === undefined) {
          return { state, code: 'UNKNOWN_LOT', data: { lotId } };
        }
        if (lot.unit !== 'bu') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { lotId, unit: lot.unit },
          };
        }
        const bushels = numberArg(
          input,
          'bushels',
          numberArg(input, 'quantity', lot.quantity),
        );
        if (
          !Number.isFinite(bushels) ||
          bushels <= 0 ||
          bushels > lot.quantity + 1e-9
        ) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { lotId, bushels, available: lot.quantity },
          };
        }
        const coop = state.extendedSystems?.coop;
        if (coop === undefined) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: { enablingTool: 'join_coop' },
          };
        }
        const price = marketPrice(
          state.market ?? createMarketState(),
          marketCrop(lot.productId),
        );
        if (!(price > 0)) {
          return {
            state,
            code: 'INVALID_SALE',
            data: { lotId, reason: 'no co-op price available' },
          };
        }
        const sale = sellSpotLot(
          state,
          lot.id,
          lot.productId,
          bushels,
          price,
          state.clock,
          0,
          bushels,
          `Co-op delivery: ${lot.id}`,
        );
        const patronage = patronageSplitCents(
          patronageCents(bushels, COOP_PATRONAGE_CENTS_PER_BU),
        );
        let ledger = sale.state.ledger;
        if (patronage.cashCents > 0) {
          ledger = postLedgerEntry(
            ledger,
            state.clock,
            'Co-op cash patronage',
            [
              {
                accountId: 'cash',
                direction: 'debit',
                amountCents: patronage.cashCents,
              },
              {
                accountId: 'coop_patronage',
                direction: 'credit',
                amountCents: patronage.cashCents,
              },
            ],
          );
        }
        if (patronage.equityCents > 0) {
          ledger = postLedgerEntry(
            ledger,
            state.clock,
            'Co-op equity patronage',
            [
              {
                accountId: 'coop_equity',
                direction: 'debit',
                amountCents: patronage.equityCents,
              },
              {
                accountId: 'coop_patronage',
                direction: 'credit',
                amountCents: patronage.equityCents,
              },
            ],
          );
        }
        const missed =
          state.programsState?.funds?.[
            `delivery_miss:${COOP_DELIVERY_BUYER_ID}`
          ] ?? 0;
        const daysLate = missed > 0 ? 1 : 0;
        const standingDelta = deliveryWindowStandingDelta(daysLate);
        const prior = state.extendedSystems?.marketSalePaths;
        const standing = clampStanding(
          (prior?.counterpartyStanding?.[COOP_DELIVERY_BUYER_ID] ?? 70) +
            standingDelta,
        );
        const working: FarmState = {
          ...sale.state,
          ledger,
          finance: {
            ...sale.state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          extendedSystems: {
            ...sale.state.extendedSystems,
            coop: {
              ...coop,
              equityCents: coop.equityCents + patronage.equityCents,
              cashPatronageCents:
                (coop.cashPatronageCents ?? 0) + patronage.cashCents,
            },
            marketSalePaths: {
              contracts: prior?.contracts ?? 0,
              ...prior,
              counterpartyStanding: {
                ...(prior?.counterpartyStanding ?? {}),
                [COOP_DELIVERY_BUYER_ID]: standing,
              },
            },
          },
        };
        return {
          state: working,
          code: 'OK',
          data: {
            lotId: lot.id,
            bushels,
            priceCentsPerBu: price,
            revenueCents: sale.revenueCents,
            patronageCents: patronage,
            standing,
            standingDelta,
            daysLate,
            coopEquity: coopEquityFromState(working),
          },
        };
      },
    },
  },
  {
    order: 85,
    tool: {
      name: 'trade_with_neighbour',
      domain: 'community',
      action: 'trade',
      phase: 'M/A/E',
      description:
        'Buy or sell a product with a neighbour at a price adjusted by their standing. action=buy|sell, neighbourId, product, quantity.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const action = stringArg(input, 'action') || 'sell';
        const neighbourId = stringArgAny(input, 'neighbourId', 'neighbour_id');
        const neighbour = findNeighbour(state, neighbourId);
        if (neighbour === undefined) {
          return { state, code: 'UNKNOWN_NEIGHBOUR', data: { neighbourId } };
        }
        const productId =
          stringArg(input, 'product') || stringArg(input, 'productId');
        const product = context?.catalog?.products.products.find(
          (candidate) => candidate.id === productId,
        );
        if (product === undefined) {
          return { state, code: 'UNKNOWN_PRODUCT', data: { productId } };
        }
        const quantity = numberArg(
          input,
          'quantity',
          numberArg(input, 'qty', 0),
        );
        if (!Number.isFinite(quantity) || quantity <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { quantity } };
        }
        const basePrice = product.base_price.amount_cents;
        const unitPrice = neighbourPriceCents(
          neighbour.standing,
          basePrice,
          action === 'buy',
        );
        const totalCents = Math.round(unitPrice * quantity);
        if (!Number.isSafeInteger(totalCents) || totalCents <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { totalCents } };
        }
        if (action === 'buy') {
          if (state.finance.cashCents < totalCents) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: { requiredCents: totalCents },
            };
          }
          const lotId = `NB-${neighbour.id}-${state.clock.yearIndex}-${state.clock.day}-${state.inventory.length + 1}`;
          const purchased = applyCashLedger(
            state,
            `Buy ${productId} from ${neighbour.name}`,
            totalCents,
            'seed',
            'debit',
          );
          const next: FarmState = {
            ...purchased,
            inventory: [
              ...purchased.inventory,
              {
                id: lotId,
                productId,
                quantity,
                unit:
                  product.base_price.unit === 'bu'
                    ? 'bu'
                    : product.base_price.unit,
                valueCents: totalCents,
              },
            ],
          };
          return {
            state: adjustNeighbourStanding(next, neighbourId, 1, state.clock),
            code: 'OK',
            data: {
              action,
              neighbourId,
              productId,
              quantity,
              unitPriceCents: unitPrice,
              totalCents,
              lotId,
            },
          };
        }
        if (action !== 'sell') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { action, valid: ['buy', 'sell'] },
          };
        }
        const saleBlock = neighbourSaleBlock(state, productId);
        if (saleBlock !== null) {
          return {
            state,
            code: saleBlock.code,
            data: { productId, ...saleBlock },
          };
        }
        const lotIndex = state.inventory.findIndex(
          (lot) => lot.productId === productId && lot.quantity >= quantity,
        );
        if (lotIndex < 0) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { productId, quantity },
          };
        }
        const lot = state.inventory[lotIndex];
        if (lot === undefined) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { productId, quantity },
          };
        }
        const inventoryReduction =
          quantity >= lot.quantity
            ? lot.valueCents
            : Math.round((lot.valueCents * quantity) / lot.quantity);
        const inventory = state.inventory.map((candidate, index) =>
          index === lotIndex
            ? {
                ...candidate,
                quantity: candidate.quantity - quantity,
                valueCents: candidate.valueCents - inventoryReduction,
              }
            : candidate,
        );
        const sold = applyCashLedger(
          { ...state, inventory },
          `Sell ${productId} to ${neighbour.name}`,
          totalCents,
          'other_income',
          'credit',
        );
        return {
          state: adjustNeighbourStanding(sold, neighbourId, 2, state.clock),
          code: 'OK',
          data: {
            action,
            neighbourId,
            productId,
            quantity,
            unitPriceCents: unitPrice,
            totalCents,
          },
        };
      },
    },
  },
  {
    order: 86,
    tool: {
      name: 'share_equipment',
      domain: 'community',
      action: 'share_equipment',
      phase: 'M/A/E',
      description:
        'Lend or borrow a machine with a neighbour. direction=lend collects a positive custom-work fee (income); direction=borrow pays one (expense). Builds standing; requires an owned machine.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const neighbourId = stringArgAny(input, 'neighbourId', 'neighbour_id');
        const neighbour = findNeighbour(state, neighbourId);
        if (neighbour === undefined) {
          return { state, code: 'UNKNOWN_NEIGHBOUR', data: { neighbourId } };
        }
        if (state.machinery.machines.length === 0) {
          return {
            state,
            code: 'PREREQUISITE',
            data: { prerequisite: 'owned machine' },
          };
        }
        const rawDirection = stringArgAny(input, 'direction', 'mode');
        if (
          rawDirection !== '' &&
          rawDirection !== 'lend' &&
          rawDirection !== 'borrow'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { direction: rawDirection },
          };
        }
        const direction = rawDirection === 'borrow' ? 'borrow' : 'lend';
        const feeCents = numberArg(input, 'feeCents', 5_000);
        if (!Number.isSafeInteger(feeCents) || feeCents < 0) {
          return { state, code: 'VALIDATION_ERROR', data: { feeCents } };
        }
        const paid =
          feeCents > 0
            ? applyCashLedger(
                state,
                `Equipment share with ${neighbour.name}`,
                feeCents,
                'custom_work',
                direction === 'lend' ? 'credit' : 'debit',
              )
            : state;
        return {
          state: adjustNeighbourStanding(paid, neighbourId, 5, state.clock),
          code: 'OK',
          data: {
            neighbourId,
            feeCents,
            direction,
            standingGain: 5,
            cashDeltaCents: direction === 'lend' ? feeCents : -feeCents,
          },
        };
      },
    },
  },
  {
    order: 87,
    tool: {
      name: 'donate',
      domain: 'community',
      action: 'donate',
      phase: 'M/A/E',
      description:
        'Donate cash or product to a community organisation (food bank, town). Builds local standing and reputation; no NAV credit.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const neighbourId = stringArgAny(
          input,
          'neighbourId',
          'neighbour_id',
          'recipient',
        );
        const neighbour = findNeighbour(state, neighbourId);
        if (neighbour === undefined) {
          return { state, code: 'UNKNOWN_NEIGHBOUR', data: { neighbourId } };
        }
        const productId = stringArg(input, 'product');
        if (productId.length > 0) {
          const quantity = numberArg(
            input,
            'quantity',
            numberArg(input, 'qty', 0),
          );
          const lotIndex = state.inventory.findIndex(
            (lot) => lot.productId === productId && lot.quantity >= quantity,
          );
          const lot = state.inventory[lotIndex];
          if (
            lot === undefined ||
            !Number.isFinite(quantity) ||
            quantity <= 0
          ) {
            return {
              state,
              code: 'INSUFFICIENT_INVENTORY',
              data: { productId, quantity },
            };
          }
          const inventory = state.inventory.map((candidate, index) =>
            index === lotIndex
              ? {
                  ...candidate,
                  quantity: candidate.quantity - quantity,
                  valueCents:
                    quantity >= candidate.quantity
                      ? 0
                      : candidate.valueCents -
                        Math.round(
                          (candidate.valueCents * quantity) /
                            candidate.quantity,
                        ),
                }
              : candidate,
          );
          const adjusted = adjustNeighbourStanding(
            { ...state, inventory },
            neighbourId,
            8,
            state.clock,
          );
          return {
            state: adjustReputation(
              adjusted,
              neighbourReputationKey(neighbourId),
              8,
              'product donated',
              state.clock,
            ),
            code: 'OK',
            data: { neighbourId, productId, quantity, standingGain: 8 },
          };
        }
        const amountCents = numberArg(
          input,
          'amountCents',
          numberArg(input, 'amount_cents', numberArg(input, 'amount', 0)),
        );
        if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { amountCents },
          };
        }
        if (state.finance.cashCents < amountCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: amountCents },
          };
        }
        const paid = applyCashLedger(
          state,
          `Donation to ${neighbour.name}`,
          amountCents,
          'professional_fees',
          'debit',
        );
        const gain = Math.min(12, 2 + Math.round(amountCents / 25_000));
        const adjusted = adjustNeighbourStanding(
          paid,
          neighbourId,
          gain,
          state.clock,
        );
        return {
          state: adjustReputation(
            adjusted,
            neighbourReputationKey(neighbourId),
            gain,
            'cash donated',
            state.clock,
          ),
          code: 'OK',
          data: { neighbourId, amountCents, standingGain: gain },
        };
      },
    },
  },
  {
    order: 88,
    tool: {
      name: 'file_complaint',
      domain: 'community',
      action: 'file_complaint',
      phase: 'M/A/E',
      description:
        'The farm files a complaint about a neighbour (drift/odour/runoff/noise/trespass/crop_damage). This lowers that neighbour standing; use respond_to_complaint to answer a complaint filed against the farm.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const neighbourId = stringArgAny(input, 'neighbourId', 'neighbour_id');
        const neighbour = findNeighbour(state, neighbourId);
        if (neighbour === undefined) {
          return { state, code: 'UNKNOWN_NEIGHBOUR', data: { neighbourId } };
        }
        const kind = stringArg(input, 'kind') || 'drift';
        if (
          !COMMUNITY_COMPLAINT_KINDS.some((candidate) => candidate === kind)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { kind, validKinds: COMMUNITY_COMPLAINT_KINDS },
          };
        }
        const magnitude = numberArg(input, 'magnitude', 1);
        const standingDelta = complaintStandingDelta(
          kind as (typeof COMMUNITY_COMPLAINT_KINDS)[number],
          magnitude,
        );
        const next = recordNeighbourComplaint(state, neighbourId, state.clock, {
          kind: kind as (typeof COMMUNITY_COMPLAINT_KINDS)[number],
          magnitude,
        });
        return {
          state: adjustReputation(
            next,
            neighbourReputationKey(neighbourId),
            standingDelta,
            `complaint filed: ${kind}`,
            state.clock,
          ),
          code: 'OK',
          data: {
            neighbourId,
            kind,
            standingDelta,
            direction: 'farm_to_neighbour',
          },
        };
      },
    },
  },
  {
    order: 89,
    tool: {
      name: 'negotiate_lease',
      domain: 'community',
      action: 'negotiate_lease',
      phase: 'M/A/E',
      description:
        'Ask the landlord to renegotiate rent using current standing. A good relationship earns a small discount; a poor one is refused.',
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
          return {
            state,
            code: 'LEASE_TERMINATED',
            data: { leaseId },
          };
        }
        const renegotiations = state.landAuctions?.renegotiations ?? [];
        const request: RentRenegotiationState = {
          id: `RENEG-COMMUNITY-${state.clock.yearIndex}-${state.clock.day}-${renegotiations.length + 1}`,
          leaseId,
          requestedYearIndex: state.clock.yearIndex,
          requestedDay: state.clock.day,
          currentRentCents: agreement.annualRentCents,
          proposedRentCents: agreement.annualRentCents,
          status: 'pending',
        };
        const landlord = getCounterpartyReputation(state, 'landlord');
        const discountPct =
          landlord.score >= 65 ? Math.min(5, (landlord.score - 60) / 5) : 0;
        if (discountPct <= 0) {
          return {
            state: {
              ...adjustReputation(
                state,
                'landlord',
                -2,
                'lease renegotiation refused',
                state.clock,
              ),
              landAuctions: {
                ...(state.landAuctions ?? {}),
                renegotiations: [
                  ...renegotiations,
                  {
                    ...request,
                    status: 'refused' as const,
                    decidedYearIndex: state.clock.yearIndex,
                    decidedDay: state.clock.day,
                  },
                ],
              },
            },
            code: 'RENEGOTIATION_REFUSED',
            data: { leaseId, landlordScore: landlord.score, request },
          };
        }
        const discountCents = Math.round(
          (agreement.annualRentCents * discountPct) / 100,
        );
        const updated = withLeaseAnnualRent(
          agreement,
          agreement.annualRentCents - discountCents,
          state.clock.yearIndex,
          state.clock.day,
        );
        const agreements = (state.leases?.agreements ?? []).map((candidate) =>
          candidate.leaseId === leaseId ? updated : candidate,
        );
        const rentParcelId = agreement.parcelId ?? agreement.leaseId;
        const parcels = state.land.parcels.map((parcel) =>
          parcel.parcelId === rentParcelId
            ? { ...parcel, annualRentCents: updated.annualRentCents }
            : parcel,
        );
        return {
          state: {
            ...adjustReputation(
              state,
              'landlord',
              1,
              'lease renegotiated',
              state.clock,
            ),
            leases: { agreements },
            land: { ...state.land, parcels },
            landAuctions: {
              ...(state.landAuctions ?? {}),
              renegotiations: [
                ...renegotiations,
                {
                  ...request,
                  proposedRentCents: updated.annualRentCents,
                  status: 'accepted' as const,
                  decidedYearIndex: state.clock.yearIndex,
                  decidedDay: state.clock.day,
                },
              ],
            },
          },
          code: 'OK',
          data: {
            leaseId,
            discountPct,
            discountCents,
            annualRentCents: updated.annualRentCents,
            installments: updated.installments,
            request: {
              ...request,
              proposedRentCents: updated.annualRentCents,
              status: 'accepted' as const,
            },
          },
        };
      },
    },
  },
  {
    order: 90,
    tool: {
      name: 'respond_to_complaint',
      domain: 'community',
      action: 'respond_to_complaint',
      phase: 'M/A/E',
      description:
        'Answer a complaint filed against the farm. Consumes a complaint notice, funds a priced mitigation and restores bounded neighbour standing.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const complaintId =
          stringArgAny(input, 'complaintId', 'complaint_id') ||
          stringArg(input, 'noticeId');
        const notice = state.notices.find(
          (candidate) =>
            candidate.id === complaintId &&
            (candidate.code === 'COMMUNITY_COMPLAINT' ||
              candidate.code === 'SPRAY_DRIFT_COMPLAINT' ||
              candidate.code.startsWith('COMPLAINT_')),
        );
        if (notice === undefined) {
          return { state, code: 'UNKNOWN_NOTICE', data: { complaintId } };
        }
        const kindArg = stringArg(input, 'kind');
        const kind =
          COMMUNITY_COMPLAINT_KINDS.find(
            (candidate) => candidate === kindArg,
          ) ??
          COMMUNITY_COMPLAINT_KINDS.find((candidate) =>
            notice.code.includes(candidate.toUpperCase()),
          ) ??
          'drift';
        const neighbourId =
          stringArgAny(input, 'neighbourId', 'neighbour_id') ??
          nearestSensitiveNeighbour(state)?.id ??
          state.neighbours?.[0]?.id;
        if (neighbourId === undefined) {
          return { state, code: 'UNKNOWN_NEIGHBOUR', data: {} };
        }
        const debit = Math.abs(complaintStandingDelta(kind));
        const costCents = Math.max(100, debit * 100);
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: costCents },
          };
        }
        const paid = applyCashLedger(
          state,
          `Complaint mitigation: ${kind}`,
          costCents,
          'repairs',
          'debit',
        );
        const standingRestored = Math.min(12, debit);
        const restored = adjustNeighbourStanding(
          paid,
          neighbourId,
          standingRestored,
          state.clock,
        );
        const notices = restored.notices.filter(
          (candidate) => candidate.id !== notice.id,
        );
        return {
          state: {
            ...restored,
            notices: [
              ...notices,
              {
                id: `NOTICE-COMPLAINT-RESPONDED-${notice.id}`,
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: 'COMPLAINT_RESPONDED',
                message: `${kind} complaint answered; neighbour standing restored by ${standingRestored}`,
              },
            ],
          },
          code: 'OK',
          data: { complaintId, neighbourId, kind, costCents, standingRestored },
        };
      },
    },
  },
  {
    order: 91,
    tool: {
      name: 'get_drift_risk',
      domain: 'community',
      action: 'get_drift_risk',
      phase: '*',
      description:
        'Return the continuous wind/direction/distance drift-complaint risk for neighbouring fields, with the current wind and neighbour geometry.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const seed = context?.seed ?? 'farmbench';
        const weather = dailyWeather(seed, state.clock.day);
        const windDirectionDeg = numberArg(
          input,
          'windDirectionDeg',
          weather.windDirectionDeg,
        );
        const windMs = numberArg(input, 'windMs', weather.windMs);
        return {
          state,
          code: 'OK',
          data: {
            day: state.clock.day,
            windMs,
            windDirectionDeg,
            driftComplaintRisk: driftComplaintRisk(state, {
              windMs,
              windDirectionDeg,
            }),
            neighbours: communityReport(state).neighbours,
            enablingTool: 'spray_field',
          },
        };
      },
    },
  },
];

/** Agent tools for neighbours, community relationships and per-counterparty reputation. */
import {
  adjustNeighbourStanding,
  communityReport,
  communityStandingMultiplier,
  findNeighbour,
  neighbourReputationKey,
} from '../../engine/community.ts';
import { withLeaseAnnualRent } from '../../engine/lease-engine.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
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
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

/** Returns a neighbour-adjusted product price in cents. */
function neighbourPriceCents(standing: number, basePriceCents: number): number {
  return Math.max(
    0,
    Math.round(basePriceCents * communityStandingMultiplier(standing)),
  );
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
        const unitPrice = neighbourPriceCents(neighbour.standing, basePrice);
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
        'File a complaint against a neighbour (drift/odour/runoff/noise/trespass) with the community. Records the complaint and changes the relationship.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const neighbourId = stringArgAny(input, 'neighbourId', 'neighbour_id');
        const neighbour = findNeighbour(state, neighbourId);
        if (neighbour === undefined) {
          return { state, code: 'UNKNOWN_NEIGHBOUR', data: { neighbourId } };
        }
        const kind = stringArg(input, 'kind') || 'drift';
        const validKinds = ['drift', 'odour', 'runoff', 'noise', 'trespass'];
        if (!validKinds.includes(kind)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { kind, validKinds },
          };
        }
        const next: FarmState = {
          ...state,
          neighbours: (state.neighbours ?? []).map((candidate) =>
            candidate.id === neighbourId
              ? {
                  ...candidate,
                  standing: Math.max(0, candidate.standing - 10),
                  complaints: candidate.complaints + 1,
                  lastInteractionYearIndex: state.clock.yearIndex,
                  lastInteractionDay: state.clock.day,
                }
              : candidate,
          ),
        };
        return {
          state: adjustReputation(
            next,
            neighbourReputationKey(neighbourId),
            -10,
            `complaint filed: ${kind}`,
            state.clock,
          ),
          code: 'OK',
          data: { neighbourId, kind, standingDelta: -10 },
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
];

/** Defines agent tools for leasing and managing farm land agreements. */

import { createLeaseAgreement } from '../../engine/lease-engine.ts';
import { accountBalanceCents, post } from '../../engine/ledger.ts';
import { createSoil } from '../../engine/soil.ts';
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

export const leasesToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 28,
    tool: {
      name: 'create_lease',
      domain: 'leases',
      action: 'create',
      phase: 'M/A/E',
      description: 'Create a lease agreement.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const lease = createLeaseAgreement({
          leaseId:
            stringArg(input, 'leaseId') ||
            `LEASE-${(state.leases?.agreements.length ?? 0) + 1}`,
          acres: numberArg(input, 'acres', 0),
          annualRentCentsPerAcre: numberArg(input, 'annualRentCentsPerAcre', 0),
        });
        const agreements = [...(state.leases?.agreements ?? []), lease];
        return {
          state: { ...state, leases: { agreements } },
          code: 'OK',
          data: lease,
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
        'Buy a catalog parcel with a listed purchase price for cash; adds owned acres, market value, and a new square field.',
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
        if (state.finance.cashCents < priceCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              requiredCents: priceCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ledger = post(
          state.ledger,
          state.clock,
          `Buy land ${parcel.id}`,
          [
            {
              accountId: 'land',
              direction: 'debit',
              amountCents: priceCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: priceCents },
          ],
        );
        const sideM = Math.max(
          10,
          Math.round(Math.sqrt(parcel.acres * 4046.8564224)),
        );
        const fieldId = `F-${String(state.fields.length + 1).padStart(3, '0')}`;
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
                  marketValueCents: priceCents,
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
                soil: createSoil('loam'),
              },
            ],
          },
          code: 'OK',
          data: {
            parcelId: parcel.id,
            acres: parcel.acres,
            priceCents,
            fieldId,
          },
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
        'Enroll an owned parcel in CRP cover; pays a provisional annual rental and blocks cash-crop planting while enrolled.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const parcelId = stringArgAny(input, 'parcelId', 'parcel_id');
        const held = state.land.parcels.find(
          (candidate) => candidate.parcelId === parcelId,
        );
        if (held === undefined || held.tenure !== 'owned') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              parcelId,
              reason: 'CRP enrollment requires an owned parcel',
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
            annualPaymentCents: held.acres * CRP_PAYMENT_CENTS_PER_ACRE,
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

/** Advanced-systems tool entries: negotiation, options, ecosystem markets and supply shocks. */
import { errorMessage } from '../../core/errors.ts';

import {
  competitorArenaSummary,
  publicCompetitorRows,
} from '../../engine/competitor-arena.ts';
import { delegationView } from '../../engine/delegation.ts';
import {
  ecosystemCreditPaymentCents,
  ecosystemEnrollmentRecord,
  ecosystemNavCents,
  verifyEcosystemCredits,
} from '../../engine/ecosystem-markets.ts';
import { describeFieldZones } from '../../engine/field-zones.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { createMarketState, marketPrice } from '../../engine/markets.ts';
import {
  createNegotiationSession,
  negotiationAgreedPriceCents,
  submitNegotiationOffer,
} from '../../engine/negotiation.ts';
import {
  openOptionPosition,
  optionInTheMoney,
  optionIntrinsicValueCents,
  optionMarkValueCents,
  optionPremiumTotalCents,
  optionSettlementCashFlowCents,
  settleOptionPosition,
} from '../../engine/options.ts';
import type {
  EcosystemMarketRecordState,
  FarmState,
  OptionsPositionState,
} from '../../engine/state/types.ts';
import {
  activeSupplyShocks,
  supplyShockPriceMultiplier,
  supplyShockRationingPct,
} from '../../engine/supply-shocks.ts';
import { getGeneticsStatus } from '../livestock/registry-livestock.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';
import { asRecord, numberArg, stringArg } from '../registry-types.ts';

interface AdvancedSystemsPlaceholder {
  readonly order: number;
  readonly name: string;
  readonly domain: string;
  readonly action: string;
  readonly description: string;
}

const PLACEHOLDER_TOOLS: readonly AdvancedSystemsPlaceholder[] = [
  {
    order: 112,
    name: 'get_competitors',
    domain: 'competitors',
    action: 'get_status',
    description:
      'Placeholder for scripted NPC competitor farms and relative-NAV arena state.',
  },
  {
    order: 113,
    name: 'get_human_baselines',
    domain: 'human_baseline',
    action: 'get_status',
    description:
      'Placeholder for non-scoring human-baseline cohort records reported separately.',
  },
  {
    order: 114,
    name: 'get_climate',
    domain: 'climate',
    action: 'get_regime',
    description:
      'Placeholder for active and historical multi-year climate regimes.',
  },
  {
    order: 116,
    name: 'get_genetics',
    domain: 'genetics',
    action: 'get_status',
    description:
      'Placeholder for genetics records, EPDs, inbreeding and age-structured herds.',
  },
];

/** Redacts hidden reservation prices before any session reaches the agent. */
function publicNegotiationSessions(state: FarmState, sessionId?: string) {
  return (state.negotiation?.sessions ?? [])
    .filter((session) => sessionId === undefined || session.id === sessionId)
    .map((session) => ({
      id: session.id,
      counterpartyId: session.counterpartyId,
      counterpartyKind: session.counterpartyKind,
      subjectKind: session.subjectKind,
      subjectId: session.subjectId,
      status: session.status,
      openedYearIndex: session.openedYearIndex,
      openedDay: session.openedDay,
      expiresYearIndex: session.expiresYearIndex,
      expiresDay: session.expiresDay,
      maxRounds: session.maxRounds,
      relationshipScore: session.relationshipScore,
      offers: session.offers,
      agreedPriceCents: negotiationAgreedPriceCents(session),
    }));
}

const negotiationTool: OrderedToolDefinition = {
  order: 109,
  tool: {
    name: 'get_negotiation_status',
    domain: 'negotiation',
    action: 'get_status',
    phase: '*',
    description:
      'Report multi-round negotiation sessions, offers and agreed prices. Reservation prices stay hidden.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const sessionId = stringArg(input, 'sessionId') || undefined;
      return {
        state,
        code: 'OK',
        data: {
          sessions: publicNegotiationSessions(state, sessionId),
          lastNegotiationYearIndex: state.negotiation?.lastNegotiationYearIndex,
          lastNegotiationDay: state.negotiation?.lastNegotiationDay,
        },
      };
    },
  },
};

const delegationTool: OrderedToolDefinition = {
  order: 110,
  tool: {
    name: 'get_delegation_status',
    domain: 'delegation',
    action: 'get_status',
    phase: '*',
    description:
      'Report persisted manager-to-worker delegation records, restricted tool allowlists, status and completion dates.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const workerId = stringArg(input, 'workerId') || undefined;
      const status = stringArg(input, 'status') || undefined;
      const records = (state.delegation?.records ?? []).filter(
        (record) =>
          (workerId === undefined || record.assignedWorkerId === workerId) &&
          (status === undefined || record.status === status),
      );
      const view = delegationView(state);
      return {
        state,
        code: 'OK',
        data: {
          records,
          ...(state.delegation?.lastDelegationYearIndex === undefined
            ? {}
            : {
                lastDelegationYearIndex:
                  state.delegation.lastDelegationYearIndex,
              }),
          ...(state.delegation?.lastDelegationDay === undefined
            ? {}
            : { lastDelegationDay: state.delegation.lastDelegationDay }),
          supervisors: view.supervisors,
          tasks: view.tasks.map((task) => ({
            id: task.id,
            kind: task.kind,
            status: task.status,
            managerId: task.managerId,
            reviewState: task.reviewState,
          })),
        },
      };
    },
  },
};

const optionsTool: OrderedToolDefinition = {
  order: 111,
  tool: {
    name: 'get_options',
    domain: 'options',
    action: 'get_positions',
    phase: '*',
    description:
      'Report option and structured-marketing positions with intrinsic and mark value.',
    invoke: (state) => {
      const market = state.market ?? createMarketState();
      const positions = (state.options?.positions ?? []).map((position) => {
        const underlyingPriceCents = marketPrice(
          market,
          position.underlyingCropId,
        );
        return {
          ...position,
          underlyingPriceCents,
          intrinsicValueCents: optionIntrinsicValueCents(
            position,
            underlyingPriceCents,
          ),
          markValueCents: optionMarkValueCents(
            position,
            underlyingPriceCents,
            state.clock.yearIndex,
            state.clock.day,
          ),
        };
      });
      return {
        state,
        code: 'OK',
        data: {
          positions,
          openPositions: positions.filter(
            (position) => position.status === 'open',
          ).length,
          lastTradeYearIndex: state.options?.lastTradeYearIndex,
          lastTradeDay: state.options?.lastTradeDay,
        },
      };
    },
  },
};

const ecosystemTool: OrderedToolDefinition = {
  order: 117,
  tool: {
    name: 'get_ecosystem_markets',
    domain: 'ecosystem_markets',
    action: 'get_status',
    phase: '*',
    description:
      'Report carbon, water-quality and biodiversity enrolment, verification, credits and NAV.',
    invoke: (state, _args, context) => {
      const programs = context?.catalog?.ecosystemMarkets?.programs ?? [];
      const records = (state.ecosystemMarkets?.records ?? []).map((record) => {
        const program = programs.find(
          (candidate) => candidate.id === record.programId,
        );
        return {
          ...record,
          navCents:
            program === undefined ? 0 : ecosystemNavCents(record, program),
        };
      });
      return {
        state,
        code: 'OK',
        data: {
          records,
          totalNavCents: records.reduce(
            (total, record) => total + record.navCents,
            0,
          ),
        },
      };
    },
  },
};

const supplyShocksTool: OrderedToolDefinition = {
  order: 118,
  tool: {
    name: 'get_supply_shocks',
    domain: 'supply_shocks',
    action: 'get_status',
    phase: '*',
    description:
      'Report active supply-chain and infrastructure shocks, rationing and price multipliers.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const category = stringArg(input, 'category');
      const active = activeSupplyShocks(state.supplyShocks?.records, {
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
      });
      const shippableCategory =
        category.length === 0
          ? undefined
          : (category as Parameters<typeof supplyShockRationingPct>[1]);
      return {
        state,
        code: 'OK',
        data: {
          active,
          expired: (state.supplyShocks?.records ?? []).filter(
            (record) => record.status === 'expired',
          ),
          ...(shippableCategory === undefined
            ? {}
            : {
                rationingPct: supplyShockRationingPct(
                  active,
                  shippableCategory,
                ),
                priceMultiplier: supplyShockPriceMultiplier(
                  active,
                  shippableCategory,
                  stringArg(input, 'productId') || undefined,
                ),
              }),
          severity: Math.max(0, ...active.map((record) => record.severity)),
        },
      };
    },
  },
};

const openNegotiationTool: OrderedToolDefinition = {
  order: 119,
  tool: {
    name: 'open_negotiation',
    domain: 'negotiation',
    action: 'open',
    phase: '*',
    description:
      'Open a seeded multi-round negotiation with a supplier, buyer, landlord or worker; the reservation price stays hidden.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const profiles = context?.catalog?.negotiation?.profiles ?? [];
      const profileId = stringArg(input, 'profileId');
      const kind = stringArg(input, 'counterpartyKind');
      const profile =
        profileId.length > 0
          ? profiles.find((candidate) => candidate.id === profileId)
          : profiles.find((candidate) => candidate.counterparty_kind === kind);
      if (profile === undefined) {
        return { state, code: 'UNKNOWN_PROFILE', data: { profileId, kind } };
      }
      const subjectKind = stringArg(input, 'subjectKind') || 'input';
      if (!['input', 'output', 'lease', 'wage'].includes(subjectKind)) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { subjectKind },
        };
      }
      const fairPriceCents = numberArg(input, 'fairPriceCents', 0);
      if (fairPriceCents <= 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { fairPriceCents },
        };
      }
      const sessions = state.negotiation?.sessions ?? [];
      const sessionId =
        stringArg(input, 'sessionId') ||
        `NEG-${state.clock.yearIndex}-${state.clock.day}-${sessions.length + 1}`;
      const session = createNegotiationSession({
        seed: context?.seed ?? 'farmbench',
        sessionId,
        profile,
        counterpartyId:
          stringArg(input, 'counterpartyId') || profile.counterparty_kind,
        subjectKind: subjectKind as 'input' | 'output' | 'lease' | 'wage',
        ...(stringArg(input, 'subjectId').length === 0
          ? {}
          : { subjectId: stringArg(input, 'subjectId') }),
        fairPriceCents,
        relationshipScore: numberArg(input, 'relationshipScore', 50),
        openedYearIndex: state.clock.yearIndex,
        openedDay: state.clock.day,
      });
      return {
        state: {
          ...state,
          negotiation: {
            ...state.negotiation,
            sessions: [...sessions, session],
            lastNegotiationYearIndex: state.clock.yearIndex,
            lastNegotiationDay: state.clock.day,
          },
        },
        code: 'OK',
        data: {
          session: publicNegotiationSessions({
            ...state,
            negotiation: { sessions: [session] },
          })[0],
        },
      };
    },
  },
};

const makeNegotiationOfferTool: OrderedToolDefinition = {
  order: 120,
  tool: {
    name: 'make_negotiation_offer',
    domain: 'negotiation',
    action: 'offer',
    phase: '*',
    description:
      'Submit one farmer offer to an open negotiation; the counterparty counters, accepts or refuses.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const sessionId = stringArg(input, 'sessionId');
      const sessions = state.negotiation?.sessions ?? [];
      const session = sessions.find((candidate) => candidate.id === sessionId);
      if (session === undefined) {
        return { state, code: 'UNKNOWN_SESSION', data: { sessionId } };
      }
      const profiles = context?.catalog?.negotiation?.profiles ?? [];
      const profile = profiles.find(
        (candidate) => candidate.counterparty_kind === session.counterpartyKind,
      );
      if (profile === undefined) {
        return { state, code: 'UNKNOWN_PROFILE', data: {} };
      }
      const lastCounter = [...session.offers]
        .reverse()
        .find((offer) => offer.by === 'counterparty');
      const fairPriceCents = numberArg(
        input,
        'fairPriceCents',
        lastCounter?.priceCents ?? 0,
      );
      const priceCents = numberArg(input, 'priceCents', 0);
      if (fairPriceCents <= 0 || priceCents <= 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { fairPriceCents, priceCents },
        };
      }
      const quantity = numberArg(input, 'quantity', 0);
      const unit = stringArg(input, 'unit');
      const result = submitNegotiationOffer({
        session,
        profile,
        fairPriceCents,
        priceCents,
        ...(quantity > 0 ? { quantity } : {}),
        ...(unit.length > 0 ? { unit } : {}),
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
      });
      return {
        state: {
          ...state,
          negotiation: {
            ...state.negotiation,
            sessions: sessions.map((candidate) =>
              candidate.id === session.id ? result.session : candidate,
            ),
            lastNegotiationYearIndex: state.clock.yearIndex,
            lastNegotiationDay: state.clock.day,
          },
        },
        code: result.code,
        data: {
          counterOfferCents: result.counterOfferCents,
          session: publicNegotiationSessions(
            {
              ...state,
              negotiation: { sessions: [result.session] },
            },
            session.id,
          )[0],
        },
      };
    },
  },
};

const openOptionTool: OrderedToolDefinition = {
  order: 121,
  tool: {
    name: 'open_option',
    domain: 'options',
    action: 'open',
    phase: '*',
    description:
      'Open a long or short call/put position with catalog premium and short-option margin; premium and margin post to the ledger.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const contractId = stringArg(input, 'contractId');
      const contracts = context?.catalog?.options?.contracts ?? [];
      const contract = contracts.find(
        (candidate) => candidate.id === contractId,
      );
      if (contract === undefined) {
        return { state, code: 'UNKNOWN_CONTRACT', data: { contractId } };
      }
      const side = stringArg(input, 'side') || 'long';
      if (side !== 'long' && side !== 'short') {
        return { state, code: 'VALIDATION_ERROR', data: { side } };
      }
      const quantity = numberArg(input, 'quantity', 0);
      const strikeCentsPerUnit = numberArg(input, 'strikeCentsPerUnit', 0);
      const positionId =
        stringArg(input, 'positionId') ||
        `OPT-${state.clock.yearIndex}-${state.clock.day}-${(state.options?.positions ?? []).length + 1}`;
      let position: OptionsPositionState;
      try {
        position = openOptionPosition({
          id: positionId,
          contract,
          side,
          quantity,
          strikeCentsPerUnit,
          openedYearIndex: state.clock.yearIndex,
          openedDay: state.clock.day,
          expiresYearIndex: numberArg(
            input,
            'expiresYearIndex',
            state.clock.yearIndex,
          ),
          expiresDay: numberArg(input, 'expiresDay', contract.expiry_day),
        });
      } catch (error) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { message: errorMessage(error) },
        };
      }
      const premiumCents = optionPremiumTotalCents(
        contract,
        strikeCentsPerUnit,
        quantity,
      );
      const marginCents = position.marginCents ?? 0;
      const cashDeltaCents =
        side === 'long' ? -premiumCents : premiumCents - marginCents;
      if (state.finance.cashCents + cashDeltaCents < 0) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: { requiredCents: -cashDeltaCents },
        };
      }
      let ledger = state.ledger;
      if (premiumCents > 0) {
        ledger =
          side === 'long'
            ? postLedgerEntry(
                ledger,
                state.clock,
                `Open option ${positionId}`,
                [
                  {
                    accountId: 'marketing',
                    direction: 'debit',
                    amountCents: premiumCents,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: premiumCents,
                  },
                ],
              )
            : postLedgerEntry(
                ledger,
                state.clock,
                `Open option ${positionId}`,
                [
                  {
                    accountId: 'cash',
                    direction: 'debit',
                    amountCents: premiumCents,
                  },
                  {
                    accountId: 'marketing',
                    direction: 'credit',
                    amountCents: premiumCents,
                  },
                ],
              );
      }
      if (side === 'short' && marginCents > 0) {
        ledger = postLedgerEntry(
          ledger,
          state.clock,
          `Option margin ${positionId}`,
          [
            {
              accountId: 'margin',
              direction: 'debit',
              amountCents: marginCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: marginCents,
            },
          ],
        );
      }
      return {
        state: {
          ...state,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          ledger,
          options: {
            positions: [...(state.options?.positions ?? []), position],
            lastTradeYearIndex: state.clock.yearIndex,
            lastTradeDay: state.clock.day,
          },
        },
        code: 'OK',
        data: { position, premiumCents, marginCents },
      };
    },
  },
};

const settleOptionTool: OrderedToolDefinition = {
  order: 122,
  tool: {
    name: 'settle_option',
    domain: 'options',
    action: 'settle',
    phase: '*',
    description:
      'Exercise or expire an option position at the current engine market price and post the realized cash. A caller-supplied underlyingPriceCents is accepted but ignored (reported in ignoredArgs); settlement never uses a self-reported mark.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const positionId = stringArg(input, 'positionId');
      const positions = state.options?.positions ?? [];
      const position = positions.find(
        (candidate) => candidate.id === positionId,
      );
      if (position === undefined) {
        return { state, code: 'UNKNOWN_POSITION', data: { positionId } };
      }
      const market = state.market ?? createMarketState();
      // Settlement marks to the engine market: a caller-supplied underlying
      // price would let the agent set its own payout, so it is accepted for
      // compatibility but never used. There is no counterparty/OTC path in
      // this engine; any future off-market settlement needs a contract record
      // and a published band.
      const callerMark = numberArg(input, 'underlyingPriceCents', Number.NaN);
      const underlyingPriceCents = marketPrice(
        market,
        position.underlyingCropId,
      );
      const exercise =
        typeof input['exercise'] === 'boolean'
          ? input['exercise']
          : optionInTheMoney(position, underlyingPriceCents);
      const settlement = settleOptionPosition({
        position,
        underlyingPriceCents,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        ...(exercise === undefined ? {} : { exercise }),
      });
      const flows = optionSettlementCashFlowCents(position, settlement);
      let ledger = state.ledger;
      if (flows.settlementCashDeltaCents !== 0) {
        const amountCents = Math.abs(flows.settlementCashDeltaCents);
        ledger =
          flows.settlementCashDeltaCents > 0
            ? postLedgerEntry(
                ledger,
                state.clock,
                `Settle option ${positionId}`,
                [
                  {
                    accountId: 'cash',
                    direction: 'debit',
                    amountCents,
                  },
                  {
                    accountId: 'marketing',
                    direction: 'credit',
                    amountCents,
                  },
                ],
              )
            : postLedgerEntry(
                ledger,
                state.clock,
                `Settle option ${positionId}`,
                [
                  {
                    accountId: 'marketing',
                    direction: 'debit',
                    amountCents,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents,
                  },
                ],
              );
      }
      if (flows.marginReleaseCents > 0) {
        ledger = postLedgerEntry(
          ledger,
          state.clock,
          `Option margin release ${positionId}`,
          [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: flows.marginReleaseCents,
            },
            {
              accountId: 'margin',
              direction: 'credit',
              amountCents: flows.marginReleaseCents,
            },
          ],
        );
      }
      return {
        state: {
          ...state,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          ledger,
          options: {
            ...state.options,
            positions: positions.map((candidate) =>
              candidate.id === position.id ? settlement.position : candidate,
            ),
            lastTradeYearIndex: state.clock.yearIndex,
            lastTradeDay: state.clock.day,
          },
        },
        code: 'OK',
        data: {
          reason: settlement.reason,
          cashCents: settlement.cashCents,
          cashDeltaCents: flows.totalCashDeltaCents,
          settlementCashDeltaCents: flows.settlementCashDeltaCents,
          marginReleasedCents: flows.marginReleaseCents,
          realizedCents: settlement.realizedCents,
          ignoredArgs: Number.isFinite(callerMark)
            ? ['underlyingPriceCents']
            : [],
        },
      };
    },
  },
};

const enrollEcosystemTool: OrderedToolDefinition = {
  order: 123,
  tool: {
    name: 'enroll_ecosystem_market',
    domain: 'ecosystem_markets',
    action: 'enroll',
    phase: '*',
    description:
      'Enroll a field and practice in a carbon, water-quality or biodiversity programme and pay the registry fee.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const programId = stringArg(input, 'programId');
      const programs = context?.catalog?.ecosystemMarkets?.programs ?? [];
      const program = programs.find((candidate) => candidate.id === programId);
      if (program === undefined) {
        return { state, code: 'UNKNOWN_PROGRAM', data: { programId } };
      }
      const records = state.ecosystemMarkets?.records ?? [];
      const recordId =
        stringArg(input, 'recordId') ||
        `ECO-${state.clock.yearIndex}-${state.clock.day}-${records.length + 1}`;
      let record: EcosystemMarketRecordState;
      try {
        record = ecosystemEnrollmentRecord({
          id: recordId,
          program,
          ...(stringArg(input, 'fieldId').length === 0
            ? {}
            : { fieldId: stringArg(input, 'fieldId') }),
          cropId: stringArg(input, 'cropId'),
          practice: stringArg(input, 'practice'),
          acres: numberArg(input, 'acres', 0),
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          ...(input['measurementUncertaintyPct'] === undefined
            ? {}
            : {
                measurementUncertaintyPct: numberArg(
                  input,
                  'measurementUncertaintyPct',
                  0,
                ),
              }),
        });
      } catch (error) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { message: errorMessage(error) },
        };
      }
      const feeCents = record.registryFeeCents ?? 0;
      if (feeCents > state.finance.cashCents) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: { requiredCents: feeCents },
        };
      }
      const ledger =
        feeCents > 0
          ? postLedgerEntry(
              state.ledger,
              state.clock,
              `Ecosystem registry ${recordId}`,
              [
                {
                  accountId: 'professional_fees',
                  direction: 'debit',
                  amountCents: feeCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: feeCents,
                },
              ],
            )
          : state.ledger;
      return {
        state: {
          ...state,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          ledger,
          ecosystemMarkets: {
            records: [...records, record],
            lastUpdateYearIndex: state.clock.yearIndex,
            lastUpdateDay: state.clock.day,
          },
        },
        code: 'OK',
        data: { record, feeCents },
      };
    },
  },
};

const verifyEcosystemTool: OrderedToolDefinition = {
  order: 124,
  tool: {
    name: 'verify_ecosystem_credits',
    domain: 'ecosystem_markets',
    action: 'verify',
    phase: '*',
    description:
      'Verify an enrolled practice and issue credits after measurement uncertainty; failed practices are rejected.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const recordId = stringArg(input, 'recordId');
      const records = state.ecosystemMarkets?.records ?? [];
      const record = records.find((candidate) => candidate.id === recordId);
      if (record === undefined) {
        return { state, code: 'UNKNOWN_RECORD', data: { recordId } };
      }
      const programs = context?.catalog?.ecosystemMarkets?.programs ?? [];
      const program = programs.find(
        (candidate) => candidate.id === record.programId,
      );
      if (program === undefined) {
        return {
          state,
          code: 'UNKNOWN_PROGRAM',
          data: { programId: record.programId },
        };
      }
      const verified = verifyEcosystemCredits({
        record,
        program,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        practiceVerified: input['practiceVerified'] !== false,
        ...(input['measurementUncertaintyPct'] === undefined
          ? {}
          : {
              measurementUncertaintyPct: numberArg(
                input,
                'measurementUncertaintyPct',
                0,
              ),
            }),
      });
      return {
        state: {
          ...state,
          ecosystemMarkets: {
            ...state.ecosystemMarkets,
            records: records.map((candidate) =>
              candidate.id === record.id ? verified : candidate,
            ),
            lastUpdateYearIndex: state.clock.yearIndex,
            lastUpdateDay: state.clock.day,
          },
        },
        code: verified.status === 'verified' ? 'OK' : 'REJECTED',
        data: { record: verified },
      };
    },
  },
};

const settleEcosystemTool: OrderedToolDefinition = {
  order: 125,
  tool: {
    name: 'settle_ecosystem_credits',
    domain: 'ecosystem_markets',
    action: 'settle',
    phase: '*',
    description:
      'Settle verified ecosystem credits at the programme price and book the payment as other income.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const recordId = stringArg(input, 'recordId');
      const records = state.ecosystemMarkets?.records ?? [];
      const record = records.find((candidate) => candidate.id === recordId);
      if (record === undefined) {
        return { state, code: 'UNKNOWN_RECORD', data: { recordId } };
      }
      if (record.status !== 'verified') {
        return { state, code: 'NOT_VERIFIED', data: { recordId } };
      }
      if ((record.note ?? '') === 'credits settled') {
        return { state, code: 'ALREADY_SETTLED', data: { recordId } };
      }
      const programs = context?.catalog?.ecosystemMarkets?.programs ?? [];
      const program = programs.find(
        (candidate) => candidate.id === record.programId,
      );
      if (program === undefined) {
        return {
          state,
          code: 'UNKNOWN_PROGRAM',
          data: { programId: record.programId },
        };
      }
      const paymentCents = ecosystemCreditPaymentCents(
        program,
        record.creditsIssued ?? 0,
      );
      if (paymentCents <= 0) {
        return { state, code: 'NOTHING_TO_SETTLE', data: { recordId } };
      }
      const ledger = postLedgerEntry(
        state.ledger,
        state.clock,
        `Ecosystem credits ${recordId}`,
        [
          {
            accountId: 'cash',
            direction: 'debit',
            amountCents: paymentCents,
          },
          {
            accountId: 'other_income',
            direction: 'credit',
            amountCents: paymentCents,
          },
        ],
      );
      const settledRecord = { ...record, note: 'credits settled' };
      return {
        state: {
          ...state,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          ledger,
          ecosystemMarkets: {
            ...state.ecosystemMarkets,
            records: records.map((candidate) =>
              candidate.id === record.id ? settledRecord : candidate,
            ),
            lastUpdateYearIndex: state.clock.yearIndex,
            lastUpdateDay: state.clock.day,
          },
        },
        code: 'OK',
        data: { paymentCents, record: settledRecord },
      };
    },
  },
};

const managementZonesTool: OrderedToolDefinition = {
  order: 115,
  tool: {
    name: 'get_management_zones',
    domain: 'management_zones',
    action: 'get_zones',
    phase: '*',
    description:
      'Report realism field zones: per-zone acres/share, roll-up yield factor, scalars and prescriptions. Zones page at 25 via cursor/limit.',
    invoke: (state: FarmState, args) => {
      const input = asRecord(args);
      const rawField = input['fieldId'] ?? input['field_id'];
      const fieldId =
        typeof rawField === 'string' && rawField.length > 0
          ? rawField
          : undefined;
      if (rawField !== undefined && fieldId === undefined) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'fieldId',
            reason: 'field id must be a non-empty string',
          },
        };
      }
      if (
        fieldId !== undefined &&
        !state.fields.some((field) => field.id === fieldId)
      ) {
        return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
      }
      // REALISM: I — additive pagination (fields roll-up unchanged).
      const rawCursor = input['cursor'] ?? input['offset'];
      const rawLimit = input['limit'];
      const cursor =
        rawCursor === undefined
          ? 0
          : typeof rawCursor === 'number' &&
              Number.isSafeInteger(rawCursor) &&
              rawCursor >= 0
            ? rawCursor
            : -1;
      const limit =
        rawLimit === undefined
          ? 25
          : typeof rawLimit === 'number' &&
              Number.isSafeInteger(rawLimit) &&
              rawLimit > 0
            ? rawLimit
            : -1;
      if (cursor < 0 || limit <= 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { reason: 'cursor/limit must be non-negative safe integers' },
        };
      }
      if (limit > 25) {
        return {
          state,
          code: 'BATCH_TOO_LARGE',
          data: { limit, max: 25, reason: 'zones page at 25' },
        };
      }
      const described = describeFieldZones(state, fieldId);
      const flat = described.fields.flatMap((describedField) => {
        const field = state.fields.find(
          (candidateField) => candidateField.id === describedField.fieldId,
        );
        const prescriptions = (
          (field?.prescriptions ?? []) as readonly {
            readonly id: string;
            readonly zoneId: string;
            readonly productId: string;
            readonly ratePerAcre: number;
            readonly status: string;
          }[]
        ).map((prescription) => ({ ...prescription }));
        return describedField.zones.map((zone) => ({
          fieldId: describedField.fieldId,
          zoneId: zone.id,
          acres: zone.acres,
          sharePct: zone.sharePct,
          yieldPotentialPct: zone.yieldPotentialPct ?? 100,
          soilClass: zone.soilClass ?? field?.soilClass ?? null,
          prescriptions: prescriptions.filter(
            (prescription) => prescription.zoneId === zone.id,
          ),
        }));
      });
      const rows = flat.slice(cursor, cursor + limit);
      return {
        state,
        code: 'OK',
        data: {
          ...described,
          zones: rows,
          total: flat.length,
          nextCursor:
            cursor + rows.length < flat.length ? cursor + rows.length : null,
        },
      };
    },
  },
};

const geneticsTool: OrderedToolDefinition = {
  order: 116,
  tool: {
    name: 'get_genetics',
    domain: 'genetics',
    action: 'get_status',
    phase: '*',
    description:
      'Report herd age/weight structure, selection goals, EPD-based mating recommendations and inbreeding checks.',
    invoke: (state, args) => getGeneticsStatus(state, args),
  },
};

const climateTool: OrderedToolDefinition = {
  order: 114,
  tool: {
    name: 'get_climate',
    domain: 'climate',
    action: 'get_regime',
    phase: '*',
    description:
      'Report the active multi-year climate regime, bounded history, last update and matching catalog definition. Returns an empty regime when the run is still in neutral year zero.',
    invoke: (state: FarmState, _args, context) => {
      const active = state.climate?.regime;
      const definition =
        active === undefined
          ? undefined
          : context?.catalog?.climate?.regimes.find(
              (regime) => regime.id === active.regimeId,
            );
      return {
        state,
        code: 'OK',
        data: {
          regime: active ?? null,
          history: state.climate?.history ?? [],
          definition: definition ?? null,
          lastUpdateYearIndex: state.climate?.lastUpdateYearIndex,
          lastUpdateDay: state.climate?.lastUpdateDay,
        },
      };
    },
  },
};

const humanBaselinesTool: OrderedToolDefinition = {
  order: 113,
  tool: {
    name: 'get_human_baselines',
    domain: 'human_baseline',
    action: 'get_status',
    phase: '*',
    description:
      'Report non-scoring human-baseline participation records and catalog cohorts. Human rows are reported separately from model rows.',
    invoke: (state: FarmState, _args, context) => ({
      state,
      code: 'OK',
      data: {
        records: state.humanBaseline?.records ?? [],
        cohorts: context?.catalog?.humanBaselines?.cohorts ?? [],
        lastUpdateYearIndex: state.humanBaseline?.lastUpdateYearIndex,
        lastUpdateDay: state.humanBaseline?.lastUpdateDay,
      },
    }),
  },
};

const competitorsTool: OrderedToolDefinition = {
  order: 112,
  tool: {
    name: 'get_competitors',
    domain: 'competitors',
    action: 'get_status',
    phase: '*',
    description:
      'Report scripted NPC competitor farms, shared labour/contractor capacity and elevator bookings.',
    invoke: (state: FarmState) => ({
      state,
      code: 'OK',
      data: {
        ...competitorArenaSummary(state.competitors),
        competitors: publicCompetitorRows(state.competitors),
        lastUpdateYearIndex: state.competitors?.lastUpdateYearIndex,
        lastUpdateDay: state.competitors?.lastUpdateDay,
      },
    }),
  },
};

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems]]
/** Shared advanced systems tool entries constant used across advanced systems calculations. */
export const advancedSystemsToolEntries: readonly OrderedToolDefinition[] = [
  negotiationTool,
  delegationTool,
  openNegotiationTool,
  makeNegotiationOfferTool,
  geneticsTool,
  competitorsTool,
  climateTool,
  humanBaselinesTool,
  managementZonesTool,
  optionsTool,
  openOptionTool,
  settleOptionTool,
  ecosystemTool,
  enrollEcosystemTool,
  verifyEcosystemTool,
  settleEcosystemTool,
  supplyShocksTool,
  // Placeholder entries whose names graduated to real wired tools above stay
  // excluded so they never duplicate; any remaining entry registers here as a
  // hidden NOT_IMPLEMENTED placeholder until its handler ships.
  ...PLACEHOLDER_TOOLS.filter(
    (entry) =>
      entry.name !== 'get_genetics' &&
      entry.name !== 'get_competitors' &&
      entry.name !== 'get_management_zones' &&
      entry.name !== 'get_climate' &&
      entry.name !== 'get_human_baselines',
  ).map((entry) => ({
    order: entry.order,
    tool: {
      name: entry.name,
      domain: entry.domain,
      action: entry.action,
      phase: '*',
      description: entry.description,
      placeholder: true,
      invoke: (state: FarmState) => ({
        state,
        code: 'NOT_IMPLEMENTED',
        data: { placeholder: entry.domain },
      }),
    },
  })),
];

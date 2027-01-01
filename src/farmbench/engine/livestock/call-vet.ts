import { recordCareTask } from '../care.ts';
import { accountBalanceCents, postLedgerEntry } from '../ledger.ts';
import { clearHerdDisease } from '../livestock-disease.ts';
import { vetScriptFor } from '../livestock-husbandry.ts';
import { isReportablePathogen } from '../livestock-reportable.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getReputationScore,
  reputationServiceFeeMultiplier,
} from '../reputation.ts';
import type { FarmState, HerdState } from '../state/types.ts';

// @lat: [[livestock-systems#Livestock systems#Routine procedures]]
type CallVetContext = Readonly<{ seed?: string }>;

type CallVetResult = {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
};

const FEE_CENTS = 8000;

export function callVetLivestock(
  state: FarmState,
  _input: Record<string, unknown>,
  herd: HerdState,
  index: number,
  _context: CallVetContext | undefined,
): CallVetResult {
  const herdId = herd.id;
  if (vetScriptFor(state, herdId, 'vet_visit') === undefined) {
    return {
      state,
      code: 'VET_SCRIPT_REQUIRED',
      data: { herdId, enablingTool: 'issue_vet_script' },
    };
  }
  if ((herd.healthPct ?? 100) >= 100 && herd.disease === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { herdId, reason: 'herd is already at full health' },
    };
  }
  // A routine paid vet call must never buy out a reportable disease or its
  // control zone. Reportable pathogens stay under the official standstill
  // until the report/depopulation path clears them; the fee is not charged.
  const reportablePathogen =
    herd.disease !== undefined && isReportablePathogen(herd.disease.pathogen)
      ? herd.disease.pathogen
      : undefined;
  if (reportablePathogen !== undefined) {
    return {
      state,
      code: 'REPORTABLE_DISEASE_HOLD',
      data: {
        herdId,
        pathogen: reportablePathogen,
        reason:
          'reportable disease cannot be cleared by a routine vet visit; file the report and complete the official response',
        enablingTool: 'manage_livestock action=report_disease',
      },
    };
  }
  const feeCents = Math.max(
    1,
    Math.round(
      FEE_CENTS *
        reputationServiceFeeMultiplier(
          getReputationScore(state, COUNTERPARTY.vet),
        ),
    ),
  );
  if (state.finance.cashCents < feeCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: { requiredCents: feeCents },
    };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Vet visit: ${herd.id}`,
    [
      { accountId: 'veterinary', direction: 'debit', amountCents: feeCents },
      { accountId: 'cash', direction: 'credit', amountCents: feeCents },
    ],
  );
  const livestock = [...state.livestock];
  livestock[index] = {
    ...clearHerdDisease(herd),
    healthPct: Math.min(100, (herd.healthPct ?? 0) + 10),
  };
  const settled = recordCareTask(
    {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      livestock,
    },
    herdId,
    'vet',
    state.clock,
  );
  return {
    state: adjustReputation(
      settled,
      COUNTERPARTY.vet,
      1,
      'vet visit settled',
      state.clock,
    ),
    code: 'OK',
    data: {
      herdId,
      feeCents,
      ...(herd.disease === undefined
        ? {}
        : { clearedDisease: herd.disease.pathogen }),
    },
  };
}

/** Worker-training tools (split from `labor.ts` for the file-size gate). */

import {
  MAX_WORKER_SKILL,
  TRAINING_COST_CENTS,
  trainWorker,
} from '../../engine/labour-management.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[tool-catalog#Tool catalog#Machinery and labor]]
/** Shared labor training tool entries constant used across labor training calculations. */
export const laborTrainingToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 95,
    tool: {
      name: 'train_worker',
      domain: 'labor',
      action: 'train',
      phase: 'M/A/E',
      description:
        'Train a hired worker: $125 cost, +0.1 skill (cap 2.0), and optionally earns a named certification. Competence is earned rather than assumed at hire.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const workerId = stringArgAny(input, 'workerId', 'worker_id');
        const workers = state.labour?.workers ?? [];
        const worker = workers.find((candidate) => candidate.id === workerId);
        if (worker === undefined) {
          return { state, code: 'UNKNOWN_WORKER', data: { workerId } };
        }
        if (!worker.employed) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'worker is not employed' },
          };
        }
        if (worker.skill >= MAX_WORKER_SKILL) {
          return {
            state,
            code: 'SKILL_CAPPED',
            data: { workerId, skill: worker.skill, max: MAX_WORKER_SKILL },
          };
        }
        if (state.finance.cashCents < TRAINING_COST_CENTS) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: TRAINING_COST_CENTS },
          };
        }
        const certification = stringArgAny(input, 'certification', 'cert');
        const trained = trainWorker(worker, {
          ...(certification.length === 0 ? {} : { certification }),
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        });
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Train worker ${workerId}`,
          [
            {
              accountId: 'professional_fees',
              direction: 'debit',
              amountCents: TRAINING_COST_CENTS,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: TRAINING_COST_CENTS,
            },
          ],
        );
        return {
          state: {
            ...state,
            labour: {
              workers: workers.map((candidate) =>
                candidate.id === workerId ? trained : candidate,
              ),
              wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
            },
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          },
          code: 'OK',
          data: {
            workerId,
            skill: trained.skill,
            certifications: trained.certifications ?? [],
            costCents: TRAINING_COST_CENTS,
          },
        };
      },
    },
  },
];

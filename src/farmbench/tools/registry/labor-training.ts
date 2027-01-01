/** Worker-training tools (split from `labor.ts` for the file-size gate). */

import {
  MAX_WORKER_SKILL,
  TRAINING_COST_CENTS,
  trainWorker,
} from '../../engine/labour-management.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  attemptCertification,
  CERT_EXAM_COST_CENTS,
  CERT_EXAM_IDS,
} from '../../engine/workforce.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[tool-catalog#Tool catalog#Machinery and labor#Labor, payroll, and training]]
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
        'Train a hired worker ($125 cost, +0.1 skill, cap 2.0), or pass a named `certification` to sit its paid, seeded exam instead ($60 / 6,000c; a pass raises skill and grants the certificate, with bounded retries and a 7-day cooldown on failure). The exam path can also be taken through manage_workforce(action=certify). Competence is earned rather than assumed at hire.',
      invoke: (state, args, context) => {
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
        const certification = stringArgAny(input, 'certification', 'cert');
        if (certification.length > 0) {
          if (!(CERT_EXAM_IDS as readonly string[]).includes(certification)) {
            return {
              state,
              code: 'UNKNOWN_PRODUCT',
              data: {
                workerId,
                certification,
                validCertifications: [...CERT_EXAM_IDS],
              },
            };
          }
          const seed =
            typeof context?.seed === 'string' && context.seed.length > 0
              ? context.seed
              : 'farmbench';
          const exam = attemptCertification(
            state,
            workerId,
            certification,
            state.clock,
            seed,
          );
          const trainedWorker = exam.state.labour?.workers.find(
            (candidate) => candidate.id === workerId,
          );
          return exam.ok
            ? {
                state: exam.state,
                code: 'OK',
                data: {
                  workerId,
                  skill: trainedWorker?.skill ?? worker.skill,
                  certifications: trainedWorker?.certifications ?? [],
                  costCents: CERT_EXAM_COST_CENTS,
                  examPassed: true,
                },
              }
            : {
                state: exam.state,
                code: exam.code,
                data: {
                  workerId,
                  certification,
                  costCents: CERT_EXAM_COST_CENTS,
                  examPassed: false,
                  ...(exam.data ?? {}),
                },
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
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: TRAINING_COST_CENTS,
            },
          };
        }
        const trained = trainWorker(worker, {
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
              ...state.labour,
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

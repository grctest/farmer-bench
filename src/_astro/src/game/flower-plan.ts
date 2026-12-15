import type { SaleGateBlock, SaleGateView } from './herd-plan';

// @lat: [[operator-dashboard#Web client#Game logic#Flower sale gate]]
/** The flower-lot facts this gate reads; a structural subset of the wire row. */
export interface FlowerSaleLot {
  readonly lotId: string;
  readonly unit?: string;
  readonly flowerGrade?: string | null;
  readonly vaseLifeDaysRemaining?: number | null;
}

/** One storage alert as the storage desk publishes it. */
export interface FlowerSaleAlert {
  readonly code: string;
  readonly message: string;
  readonly enablingTool: string;
}

const COOLER_CODES = new Set(['COOLING_REQUIRED', 'COOLER_FULL']);

/**
 * Ordered sale gate for one flower lot. Purpose: flower sales share the same
 * gate as livestock and grain, so a refused bunch sale names the check that
 * refused it instead of reading like a bug. Owner: this file. Sync: every row
 * is a published lot or storage-alert field; cooler temperature and the grade
 * price ladder are not projected, so they stay `not-published`.
 */
export function flowerSaleGate(
  lot: FlowerSaleLot,
  alerts: readonly FlowerSaleAlert[] = [],
): SaleGateView {
  const cooler = alerts.find((alert) => COOLER_CODES.has(alert.code));
  const vaseLife = lot.vaseLifeDaysRemaining;
  const blocks: SaleGateBlock[] = [
    cooler === undefined
      ? {
          id: 'cooler',
          label: 'Cooler',
          status: 'open',
          detail: 'No cooler alert is published for the flower stores.',
        }
      : {
          id: 'cooler',
          label: 'Cooler',
          status: 'blocked',
          detail: `${cooler.code}: ${cooler.message}`,
          remedy: cooler.enablingTool,
        },
    vaseLife === undefined || vaseLife === null
      ? {
          id: 'vase-life',
          label: 'Vase life',
          status: 'not-published',
          detail: 'The lot row does not publish remaining vase life.',
        }
      : vaseLife <= 0
        ? {
            id: 'vase-life',
            label: 'Vase life',
            status: 'blocked',
            detail:
              'The lot is past its vase life; it can only settle as a cull or disposal, not a fresh sale.',
          }
        : vaseLife <= 2
          ? {
              id: 'vase-life',
              label: 'Vase life',
              status: 'warn',
              detail: `${vaseLife} day(s) left; cool or sell this lot now.`,
            }
          : {
              id: 'vase-life',
              label: 'Vase life',
              status: 'open',
              detail: `${vaseLife} day(s) left.`,
            },
    lot.flowerGrade === 'cull'
      ? {
          id: 'grade',
          label: 'Grade',
          status: 'warn',
          detail: 'Cull flowers settle at the cull price, not the bunch price.',
        }
      : lot.flowerGrade === undefined || lot.flowerGrade === null
        ? {
            id: 'grade',
            label: 'Grade',
            status: 'not-published',
            detail: 'The lot is ungraded.',
          }
        : {
            id: 'grade',
            label: 'Grade',
            status: 'open',
            detail: `Graded ${lot.flowerGrade}.`,
          },
    {
      id: 'price',
      label: 'Settlement price',
      status: 'not-published',
      detail:
        'The market register publishes one price per flower product; the grade ladder and the settled bunch price are not projected.',
    },
    {
      id: 'buyer-test',
      label: 'Buyer acceptance',
      status: 'not-published',
      detail:
        'Florist acceptance and shelf-life checks happen at the buyer; the settlement receipt reports the outcome.',
    },
  ];
  return {
    blocked: blocks.some((block) => block.status === 'blocked'),
    blocks,
  };
}

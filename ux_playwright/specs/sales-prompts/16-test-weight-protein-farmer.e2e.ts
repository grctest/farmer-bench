import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Test weight and protein - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Quality card on the harvest banner and lot
 * card, a "protein target" suggestion during the growing season and the
 * elevator band ladder.
 *
 * Analysis (Partially supported): test weight and protein are published on the
 * lot with a catalog-scaled test-weight gauge and the sample tool exists, but
 * there is no band ladder, no price effect per band, no segregation panel
 * beyond a bin-mixing warning and no malting-contract surface; protein is a
 * bare number with no band, buyer meaning or timestamp.
 *
 * Results (prompt_results/agent-sales-readiness-v2/16-test-weight-protein-farmer):
 * Ready with defects; findings 2 medium, 3 low - harvestGrade ignores protein
 * (F-16-01), the malting premium is paid only on elevator/specialty settlement
 * (F-16-02), protein projections can diverge from the stored value (F-16-03),
 * the observation quote and sale price differ by the lot value factor (F-16-04)
 * and the harvest summary omits protein (F-16-05).
 */
const prompt = loadPrompt('sales-prompts/16-test-weight-protein-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The harvest sample shows test weight, protein, band and sample time.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // Test weight and protein exist only inside a lot's Quality detail, which
    // needs a harvested lot, and the sample tool is a generic form.
    await expect(
      office.getByRole('heading', { name: /Saleable lots/ }),
    ).toBeVisible();
    // Engine authority (stage 5, stage 8): the malting band and its premium
    // are published constants - 9-12.5% protein, +150 c/bu.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const schedule = await submitTurn(page.request, sessionId, [
        { name: 'get_quality_schedule', args: { crop: 'barley' } },
      ]);
      expect(schedule.ok, `the schedule should read: ${schedule.code}`).toBe(
        true,
      );
      expect(
        detailsOf(schedule)['maltingPremiumCentsPerBu'],
        'a malting lot carries a 150 c/bu premium',
      ).toBe(150);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: test weight (lb/bu) and protein (%) appear only in a lot Quality detail with no band and no sample time, and the sample action is a generic form with no result card; F-16-01 also leaves harvestGrade with no protein input, so only barley grades on protein',
    );
    await expect(office.getByText(/sample time/i)).toBeVisible();
  });

  test('The band ladder shows the price effect of each band.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The only band vocabulary on the desk belongs to buyer standing.
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    await expect(office.getByText('Band').first()).toBeVisible();
    // Engine authority (stage 3): the malting protein spec is one published
    // band, and the N guidance response surface is derived from it.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const guidance = await submitTurn(page.request, sessionId, [
        { name: 'get_malting_n_guidance', args: {} },
      ]);
      expect(guidance.ok, `the guidance should read: ${guidance.code}`).toBe(
        true,
      );
      expect(
        detailsOf(guidance)['targetProteinPct'],
        'the malting spec is the published 9-12.5% band',
      ).toEqual([9, 12.5]);
      // F-16-03: a caller-supplied soil N is honoured instead of the field's.
      const steered = await submitTurn(page.request, sessionId, [
        { name: 'get_malting_n_guidance', args: { soilNSupplyLbAc: 9999 } },
      ]);
      expect(
        detailsOf(steered)['soilNSupplyLbAc'],
        'the guidance derives soil N from field state, never the caller',
      ).not.toBe(9999);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no quality band ladder and no per-band price effect - the buyer standing band is a different thing entirely; F-16-03 lets a caller steer the protein projection',
    );
    await expect(office.getByText(/band ladder/i)).toBeVisible();
  });

  test('Segregation warns about value lost to blending before it happens.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: /Saleable lots/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the bin-mixing warning is one sentence that mentions grade, never the lost premium in dollars, and no band-based routing action exists',
    );
    await expect(office.getByText(/value lost/i)).toBeVisible();
  });

  test('A malting contract shows its requirements and penalties before signing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the contract book is a generic card list with a max-moisture row - no malting card lists protein or test-weight requirements, the premium and the penalty before signing; F-16-02 also pays the malting premium only on the elevator/specialty paths',
    );
    await expect(office.getByText(/malting/i).first()).toBeVisible();
  });

  test('The settlement ticket applies the same band the player saw.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: no quality band is shown on the lot card, so no settlement ticket can apply or repeat the band the player saw - the quote applies a grade discount only; F-16-02 pays the 150 c/bu malting premium only at the elevator, and F-16-05 keeps protein out of the year's harvest summary",
    );
    await expect(office.getByText(/band applied/i)).toBeVisible();
  });

  test('The same seed produces the same samples, bands and settlements.', async ({
    page,
  }) => {
    const fingerprint = async (sessionId: string): Promise<string> => {
      const detail = await sessionDetail(page.request, sessionId);
      const context = detail.context as unknown as Record<string, unknown>;
      return JSON.stringify({
        finance: context['finance'],
        desks: context['desks'],
        crops: context['crops'],
      });
    };
    const first = await createSession(page.request, { seed: 'ux-test-weight' });
    const second = await createSession(page.request, {
      seed: 'ux-test-weight',
    });
    try {
      expect(
        await fingerprint(second.sessionId),
        'the same seed rebuilds the same sample and band inputs',
      ).toBe(await fingerprint(first.sessionId));
    } finally {
      await stopSession(page.request, first.sessionId);
      await stopSession(page.request, second.sessionId);
    }
  });

  test('Test weight (lb/bu) and protein (%) are bounded, unit-labelled and time-stamped; no unit is swapped anywhere in the flow.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    // Engine authority (stage 4): test weight is a published band in lb/bu.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const schedule = await submitTurn(page.request, sessionId, [
        { name: 'get_quality_schedule', args: { crop: 'corn' } },
      ]);
      const band = detailsOf(schedule)['testWeight'] as {
        testWeightLbPerBu: number;
        minTestWeightLbPerBu: number;
      };
      expect(band.minTestWeightLbPerBu, 'corn grades on a 56 lb/bu floor').toBe(
        56,
      );
      expect(
        band.testWeightLbPerBu,
        'the realized test weight is a lb/bu number',
      ).toBeGreaterThanOrEqual(56);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no control or readout bounds test weight or protein, labels both units together, or stamps a sample time on the market view',
    );
    await expect(office.getByText(/lb\/bu/i).first()).toBeVisible();
    await expect(office.getByText(/protein/i).first()).toBeVisible();
  });

  test("The sale dialog shows the buyer's band and its price effect before Review, and the receipt applies that same band.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Buyers & elevator' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: the sale dialog has no buyer band line for the lot's quality and no receipt applying it - counterparty badges show standing, not a quality band; F-16-04 also lets the displayed quote differ from what sell_spot may pay by the lot value factor",
    );
    await expect(office.getByText(/buyer's band/i)).toBeVisible();
  });

  test('An unsampled lot reads "not sampled" with no band price, never a feed-band default.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: /Saleable lots/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an unsampled lot prints "ungraded" and still carries a net quote - no "not sampled" state withholds a band price',
    );
    await expect(office.getByText(/not sampled/i)).toBeVisible();
  });

  test('At 360 px the ladder has no horizontal overflow, targets are 44 px, and axe is clean with the sale dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await marketDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names that the band shown in the ladder is the band applied on the ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no quality band on the ladder and none on the ticket, so the two cannot be compared',
    );
    await expect(office.getByText(/band applied on the ticket/i)).toBeVisible();
  });
});

import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Grain grade haircut - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Grade badge on the lot card, the elevator
 * offer card, the "improve before you sell" suggestion and the settlement
 * ticket.
 *
 * Analysis (Partially supported): grade and the rate behind the haircut are
 * already on every saleable lot and inside the sale estimate, but the discount
 * is never shown as bushels and dollars per grade, there is no discount ladder
 * or grade guide, buyer comparison only varies standing rather than grade
 * standards, and the elevator's own grade-and-dockage matrix is explicitly not
 * projected into the dashboard.
 *
 * Results (prompt_results/agent-sales-readiness-v2/13-grain-grade-haircut-farmer):
 * overall Functional; findings 3 low - the ticket grade line is display-only
 * with no equality assertion (GG-1), a frozen derived multiplier comes from an
 * unfrozen canonical table (GG-2) and two grade-resolution seams serve the same
 * lot (GG-3).
 */
const prompt = loadPrompt('sales-prompts/13-grain-grade-haircut-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The Market desk with the guided sale wizard open inside it. */
async function guidedSale(page: Page): Promise<Locator> {
  const office = await marketDesk(page);
  await office.getByRole('button', { name: 'Guided sale' }).click();
  return office;
}

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
}

/** The canonical grade ladder the engine publishes for a crop. */
async function gradeLadder(
  page: Page,
  sessionId: string,
): Promise<Record<string, number>> {
  const schedule = await submitTurn(page.request, sessionId, [
    { name: 'get_quality_schedule', args: { crop: 'corn' } },
  ]);
  expect(schedule.ok, `the schedule should read: ${schedule.code}`).toBe(true);
  return detailsOf(schedule)['gradeDiscounts'] as Record<string, number>;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every lot shows a grade and the factors behind it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await guidedSale(page);
    await expect(
      office.getByText(
        'Pick the lot to sell. Quality and the engine quote come from the market projection.',
      ),
    ).toBeVisible();
    // The empty state is honest: no lot is invented.
    await expect(
      office.getByText('No saleable lots in storage.').first(),
    ).toBeVisible();
    // Engine authority (stage 3): the published ladder is the canonical table,
    // US No. 1 = 0, US No. 2 = 0.02, US No. 3 = 0.05, sample = 0.15.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const ladder = await gradeLadder(page, sessionId);
      expect(ladder['US No. 1'], 'top grade has no haircut').toBe(0);
      expect(ladder['US No. 2'], 'grade 2 pays 2%').toBe(0.02);
      expect(ladder['US No. 3'], 'grade 3 pays 5%').toBe(0.05);
      expect(ladder['sample'], 'sample grade pays 15%').toBe(0.15);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the grade is a bare cell on the lot row (or "ungraded"), and its factors sit two disclosures down in Quality detail - there is no grade chip with a cause on the lot, and the elevator offer card does not exist',
    );
    await expect(
      office.getByRole('columnheader', { name: 'Grade' }),
    ).toBeVisible();
  });

  test('The discount appears as its own line on the settlement ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await guidedSale(page);
    await expect(office.getByText('Pick a lot first.')).toBeVisible();
    test.fail(
      true,
      'gap: the sale estimate carries one merged "Haircut (engine quote)" line in $/unit and the settlement receipt collapses the grade into a generic Discount row - no ticket line names the grade discount with $/bu and the total; GG-1 leaves that line a display-only restatement with no equality assertion against the canonical haircut',
    );
    await expect(office.getByText(/grade discount/i).first()).toBeVisible();
  });

  test('Buyer comparison uses the same lot and shows every deduction.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: /Saleable lots/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the "Compare buyers for lot" table only varies buyer standing, assumes every buyer applies the same grade and deductions, and lives outside the sale dialog - it is not shown at all without a saleable lot',
    );
    await expect(
      office.getByRole('combobox', { name: 'Compare buyers for lot' }),
    ).toBeVisible();
  });

  test('The same lot never displays two conflicting grades in different panels.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: /Saleable lots/ }),
    ).toBeVisible();
    // Engine authority (stage 3, stage 6): the ladder and its canonical copy
    // are one table, so the two grade helpers cannot numerically disagree.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const schedule = await submitTurn(page.request, sessionId, [
        { name: 'get_quality_schedule', args: { crop: 'corn' } },
      ]);
      const published = detailsOf(schedule);
      expect(
        published['gradeDiscounts'],
        'the forwarded table equals the canonical table',
      ).toEqual(published['canonicalGradeDiscounts']);
      expect(
        published['defaultDiscountRate'],
        'US No. 1 is the zero-haircut default',
      ).toBe(0);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: SaleableLotView.grade and StorageLotView.grade are separate projections, and no panel labels one authoritative grade or offers a disagreement report - a sample can add a second grade with no authority label; GG-3 keeps two grade-resolution seams for the same lot',
    );
    await expect(office.getByText(/authoritative grade/i)).toBeVisible();
  });

  test('Improvement actions show cost, expected grade and break-even before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // Drying is a real catalog action, so the lever exists.
    await office.getByRole('button', { name: 'More tools' }).click();
    const index = page.getByRole('dialog', { name: 'All farm tools' });
    await expect(index).toBeVisible();
    await index
      .getByRole('textbox', { name: 'Search tools' })
      .fill('Dry stored grain');
    await expect(
      index.getByRole('button', { name: /Dry stored grain/ }).first(),
    ).toBeVisible();
    // Engine authority (stage 7): drying is a priced regrade lever that can
    // lift a high-moisture lot and change its realized price.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const context = await turnContext(page.request, sessionId);
      expect(
        (context.tools ?? []).some((tool) => tool.name === 'manage_storage'),
        'the engine publishes the storage/drying tool',
      ).toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the dry form shows no cost, no expected grade and no break-even, and there is no clean or legal-blend lever at all - the action catalog offers dry, store, move, aerate and prep only',
    );
    await expect(office.getByText(/break-even/i)).toBeVisible();
  });

  test('The same seed produces the same buyer grade and the same settlement.', async ({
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
    const first = await createSession(page.request, { seed: 'ux-grain-grade' });
    const second = await createSession(page.request, {
      seed: 'ux-grain-grade',
    });
    try {
      expect(
        await fingerprint(second.sessionId),
        'the same seed rebuilds the same grades and settlement inputs',
      ).toBe(await fingerprint(first.sessionId));
    } finally {
      await stopSession(page.request, first.sessionId);
      await stopSession(page.request, second.sessionId);
    }
  });

  test('No raw tool name, JSON or lot id appears on the grade panel, buyer comparison or ticket; an id appears only in a hover title where it disambiguates two lots.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await plainLanguage(page);
    await expect(
      office.getByRole('heading', { name: /Saleable lots/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no grade panel or buyer comparison to inspect, and the lot table prints the lot id as plain text with no hover-title-only rule',
    );
    await expect(office.getByRole('region', { name: /grade/i })).toBeVisible();
  });

  test('The sell dialog shows grade, discount, fees and net before Review, and ends in a receipt that stays until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await guidedSale(page);
    await expect(office.getByText('Pick a lot first.')).toBeVisible();
    test.fail(
      true,
      'gap: the sale preview has no grade/discount/fees block of its own, and the action dialog receipt offers a generic "Do another" with no lot context and no staying receipt',
    );
    await expect(office.getByText(/Do another lot/i)).toBeVisible();
  });

  test('Every ladder number is bounded (Grade 1 to sample grade), labelled ($/bu and total for a stated bushel count), and the worked example states its quantity.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await guidedSale(page);
    await expect(office.getByText('Pick a lot first.')).toBeVisible();
    // Engine authority (stage 3): every published rung is a bounded rate.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const ladder = await gradeLadder(page, sessionId);
      const rates = Object.values(ladder);
      expect(rates.length, 'the ladder has its published rungs').toBeGreaterThan(
        1,
      );
      expect(
        rates.every((rate) => rate >= 0 && rate <= 0.15),
        'every rung is bounded between no haircut and sample grade',
      ).toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the only ladder is Base / Grade / Standing / Net - there is no per-grade discount ladder with $/bu and total for a stated bushel count, and no worked example',
    );
    await expect(office.getByText(/worked example/i)).toBeVisible();
  });

  test('At 360 px the ladder and comparison have no horizontal overflow, targets are 44 px, and axe is clean with the sale dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await marketDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names that an unsampled lot shows no discount and cannot be sold as if it had one.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await guidedSale(page);
    await expect(
      office.getByText('No saleable lots in storage.').first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an ungraded lot still shows a net quote and a computed haircut - there is no "not sampled" state that withholds the discount, and the sample button sits in a generic form',
    );
    await expect(office.getByText(/not sampled/i)).toBeVisible();
  });
});

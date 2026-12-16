import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Extension bulletin - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Advisors tray, the Sunday bulletin
 * card, the Field card's "read up before you plant" suggestion and the Today
 * card when a timely question is better asked early.
 *
 * Analysis (Partially supported): the extension office is a real free advice
 * source (0.78 accuracy, 3-day lag, 0.25 owner-hours), the pending request is
 * already projected with its due day, and the farm publishes dated deadlines
 * and planting windows - but there is no bulletin card, no lag timeline that
 * sets the answer day against a decision deadline, no brief that separates
 * evidence from recommendation, and no planning-ahead reminder, so "slow but
 * solid" is a fact in a table rather than a lesson.
 *
 * Results (prompt_results/entity-readiness/contractors/extension-bulletin):
 * partially functional; findings 2 high, 5 medium, 2 low - the owner-hour
 * counter never resets so the 16 h/day guard becomes a lifetime cap (EB-04),
 * realized directional correctness is 100% rather than the published 78%
 * (EB-05), weather topics skip the 3-day lag (EB-06) and a full pending queue
 * silently evicts a charged request (EB-07).
 */
const prompt = loadPrompt('plan-prompt/contractors-26-extension-bulletin.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student understands the three-day lag before requesting advice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    const row = office.getByRole('row', { name: /Extension Bulletin/ });
    // The lag is published in the source catalog...
    await expect(row).toContainText('3 d');
    test.fail(
      true,
      'gap: the ask dialog is the generic get_advice form - the three-day lag is not stated where the request is made (the engine stages market-topic requests with dueAt = D + 3)',
    );
    await expect(office.getByText(/answer in 3 days/)).toBeVisible();
  });

  test('The UI warns when the answer will arrive after the decision deadline.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Town board')).toBeVisible();
    test.fail(
      true,
      'gap: deadlines and pending due days exist separately, but nothing joins them or warns that the answer lands after the decision; EB-06 also leaves weather-topic reads with no due day at all',
    );
    await expect(office.getByText(/arrives after the deadline|too late/i)).toBeVisible();
  });

  test('The brief separates recommendation from evidence.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: a read is a card with a value and a band, not a brief with separate recommendation, evidence and "not sure about" blocks',
    );
    await expect(office.getByRole('heading', { name: 'Recommendation' })).toBeVisible();
    await expect(office.getByRole('heading', { name: 'Evidence' })).toBeVisible();
  });

  test('The zero cash cost and the owner-hour cost are both visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    const row = office.getByRole('row', { name: /Extension Bulletin/ });
    await expect(row).toContainText('free');
    test.fail(
      true,
      'gap: the row shows the zero cash cost but not the 0.25 owner-hours; the ask control shows neither. EB-04: the owner-hour seam never resets, so after 64 reads the 16 h/day guard returns NO_OPERATOR for the rest of the run',
    );
    await expect(office.getByText('0.25 owner-hours')).toBeVisible();
  });

  test('The compare tray shows the trade-off against faster and noisier sources.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('Source catalog')).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Lag' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no compare tray - only a static source table with no same-question comparison and no "what you get" line per source (extension 0.78 accuracy / 3-day lag versus paid weather 0.82 / 0-day and neighbour coffee 0.55 / 1-day)',
    );
    await expect(
      office.getByRole('region', { name: /Compare sources/ }),
    ).toBeVisible();
  });

  test('Duplicate requests never charge twice.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: dedupe exists server-side but DUPLICATE_ADVICE_REQUEST is never presented as a card, so the no-second-charge behaviour is only discovered; EB-07 lets a full 24-request queue silently evict a charged request and its request key',
    );
    await expect(office.getByText(/Already asked|existing request/i)).toBeVisible();
  });

  test('No raw tool name, bulletin id or JSON appears on the tray or the brief.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    test.fail(
      true,
      'gap: there is no tray or brief; pending reads print their id in mono where a bulletin should open by topic and date',
    );
    await plainLanguage(page);
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/No bulletin yet/),
    ).toBeVisible();
  });

  test('The ask dialog shows the owner-hours, the three-day lag and the answer date before the request.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(
      office.getByRole('row', { name: /Extension Bulletin/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: get_advice exposes topic, a free-text source id and signalRef only - owner-hours, lag and the answer date are never shown before the request',
    );
    await expect(
      office.getByRole('button', {
        name: /Ask.*0\.25 owner-hours.*3 days/,
      }),
    ).toBeVisible();
  });

  test('The brief has a heading outline, and recommendation and evidence are separate labelled sections.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: the read card has no heading outline and no labelled recommendation, evidence or "not sure about" sections',
    );
    await expect(office.getByRole('heading', { name: 'Recommendation' })).toBeVisible();
    await expect(office.getByRole('heading', { name: 'Evidence' })).toBeVisible();
  });

  test('The lag timeline warns on screen when the answer will arrive after the deadline.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: there is no lag timeline with request day, answer day and deadline markers, so no warning can appear',
    );
    await expect(office.getByText(/asked today/)).toBeVisible();
    await expect(office.getByText(/answer day/)).toBeVisible();
  });

  test('A 360 px render of the brief has no horizontal overflow, and axe reports no serious or critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no bulletin brief to render at 360 px; only the open Info desk could be checked for overflow and axe',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('heading', { name: 'Recommendation' }),
    ).toBeVisible();
  });
});

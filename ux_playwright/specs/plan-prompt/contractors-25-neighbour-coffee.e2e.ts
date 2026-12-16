import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Neighbour coffee - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Advisors tray, the kitchen-table advice
 * card and the Today card when a neighbour drops by.
 *
 * Analysis (Partially supported): the neighbour already exists as a rumour
 * speaker with a published reliability band and as a free-in-cash advice
 * source that costs 0.25 owner-hours and a day, and the town board renders
 * rumours with words and dots, but there is no coffee card, no ask receipt, no
 * compare tray across sources and no journal verdict, so the "free advice is
 * not free" lesson rests on one line in a source table.
 *
 * Results (prompt_results/entity-readiness/contractors/neighbour-coffee):
 * partially functional; findings 2 high, 5 medium, 2 low - the owner-hour
 * counter never resets so the 16 h/day guard becomes a lifetime cap (NC-04),
 * realized directional correctness is 100% rather than the published 55%
 * (NC-07), weather topics skip the 1-day lag (NC-05) and a full pending queue
 * silently evicts a charged request (NC-06).
 */
const prompt = loadPrompt('plan-prompt/contractors-25-neighbour-coffee.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see that the coffee advice is free in cash but costs owner-hours and a day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    const row = office.getByRole('row', { name: /Neighbour Coffee/ });
    // The source table publishes the cash cost and the one-day lag.
    await expect(row).toContainText('free');
    await expect(row).toContainText('1 d');
    test.fail(
      true,
      'gap: owner-hours are not in the row or on any card - 0.25 owner-hours is only charged server-side, so the morning is spent invisibly. NC-04: the infoNetwork owner-hour seam never resets, so after 64 reads the 16 h/day guard returns NO_OPERATOR permanently',
    );
    await expect(office.getByText('0.25 owner-hours')).toBeVisible();
  });

  test('The advice is clearly informal and carries a reliability hint.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The town board is honest that its bands are not a measured hit rate.
    await expect(office.getByText('Town board')).toBeVisible();
    await expect(
      office.getByText(/Reliability is based on past rumours for this kind of tip, not a/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the reliability word lives on the town board, not on the delivered advice read, which uses a different high/medium/low confidence vocabulary. NC-07: the published 0.55 accuracy is not the realized hit rate - the read envelope [0.837, 1.323] never changes sign',
    );
    await expect(office.getByText(/informal advice/i)).toBeVisible();
  });

  test('The compare tray lets the student weigh it against other sources.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    // Every source is in one catalog, but there is nothing to compare with.
    await expect(office.getByText('Source catalog')).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Accuracy' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no compare tray - the source table is a static catalog with no same-question comparison and no request from a card',
    );
    await expect(
      office.getByRole('region', { name: /Compare sources/ }),
    ).toBeVisible();
  });

  test('The journal records the outcome and shows which sources were right.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Skill & value' })).toBeVisible();
    test.fail(
      true,
      'gap: outcomes exist per topic in the engine, but no surface gives a per-source verdict such as "the neighbour was right about price and wrong about weather"',
    );
    await expect(office.getByText(/which sources were right/i)).toBeVisible();
  });

  test('A wrong note is treated as a learning moment, not a bug.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/not a promise/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no journal verdict, so a wrong note has nowhere to be recorded as a lesson with a check or shrug glyph',
    );
    await expect(office.getByText(/learning moment|no penalty/i)).toBeVisible();
  });

  test('Duplicate reads never charge twice.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: the duplicate is deduped server-side as DUPLICATE_ADVICE_REQUEST, but no card shows the existing pending read or says no second charge was made. NC-06: at 24 pending requests the oldest is silently evicted after its owner hours were charged, which can also allow a same-day re-purchase',
    );
    await expect(office.getByText(/Already asked|existing note/i)).toBeVisible();
  });

  test('No raw tool name, note id or JSON appears on the tray or the note.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    test.fail(
      true,
      'gap: there is no tray or note surface; read ids are printed in mono in the inbox list where the note should be named by topic and date',
    );
    await plainLanguage(page);
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/No notes yet/),
    ).toBeVisible();
  });

  test('The cost line "free in cash - 0.25 owner-hours - answer tomorrow" is visible before the ask, not after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(
      office.getByRole('row', { name: /Neighbour Coffee/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: get_advice exposes topic, a free-text source id and signalRef only - the cost line is never shown before the ask. The published row is 0c, lag 1 day, 0.25 owner-hours with no seller conflict',
    );
    await expect(
      office.getByRole('button', {
        name: /Ask.*free in cash.*0\.25 owner-hours.*answer tomorrow/,
      }),
    ).toBeVisible();
  });

  test('The reliability band is stated in words, and the note separates fact from opinion.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Town board')).toBeVisible();
    await expect(
      office.getByText(/Reliability is based on past rumours/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no kitchen-table note, so no footer splits fact from opinion or links "check the board" to the real price',
    );
    // Bands are rendered as words plus dots, never colour alone.
    await expect(
      office.getByText(/hit or miss|often right|usually right|often wrong|guessy/).first(),
    ).toBeVisible();
    await expect(office.getByText(/fact/i).first()).toBeVisible();
    await expect(office.getByText(/opinion/i).first()).toBeVisible();
  });

  test('Asking ends in an in-dialog confirmation with the answer day, not a silent queue.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: asking ends in the generic settlement receipt; it carries no question, owner-hours spent, answer day or where the note will appear. NC-05: a weather-topic read from this source charges the hours but never receives the 1-day lag or a decision-usable signal',
    );
    await expect(office.getByText(/answer arrives|answer tomorrow/i)).toBeVisible();
  });

  test('A 360 px render of the note has no horizontal overflow, and axe reports no serious or critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no kitchen-table note to render at 360 px; only the open Info desk could be checked for overflow and axe',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/kitchen-table note/i),
    ).toBeVisible();
  });
});

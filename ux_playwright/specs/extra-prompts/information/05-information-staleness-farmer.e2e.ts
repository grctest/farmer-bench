import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice, openTray } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Information-staleness farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Records desk expiring shelf, the imagery
 * alert on the field card, the record detail drawer and the refresh action
 * chip.
 *
 * Analysis (Partially supported): Advice, sensors and subscriptions show expiry
 * and days left, and pre-expiry advice alerts fire in the journal's Alerts tab,
 * but there is no expiring shelf, no status filter, no inline refresh action,
 * and imagery has no player surface at all.
 *
 * Results (prompt_results/agent-extra-readiness/information/information-staleness-farmer):
 * 8 stages audited, 6 work (one only while the refresh tool stays callable),
 * 2 partial (the A/B run was not re-probed); findings 1 high (ST-01 expired imagery
 * orders are never pruned, so the 12-order cap permanently disables
 * order_imagery - the tool every imagery alert names), 3 low (ST-02, ST-03,
 * ST-04). The 365-day dating algebra and the 2-day warning windows are correct.
 */
const prompt = loadPrompt('extra-prompts/information/05-information-staleness-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every advice and imagery record shows its made date and expiry date.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const inbox = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Advice inbox' })
      .first();
    await expect(inbox.getByText('Advice reads')).toBeVisible();
    await expect(
      inbox
        .getByText(/No active advice reads|Expires day \d+|Expiry not published/)
        .first(),
      'every advice row publishes its expiry or says it has none',
    ).toBeVisible();
    test.fail(
      true,
      'gap: the advice row shows only its age badge and expiry; its made day lives inside the collapsed "Published detail" block, and imagery has no player surface at all',
    );
    await expect(inbox.getByText(/made day \d+/i).first()).toBeVisible();
  });

  test('A pre-expiry warning names the refresh action, and the action works.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await page.getByRole('button', { name: /^alerts \(/i }).click();
    const alerts = page.getByRole('region', { name: 'Journal alerts' });
    await expect(alerts).toBeVisible();
    expect(
      await alerts.innerText(),
      'the alerts tab never dumps a raw payload',
    ).not.toMatch(/[{[]\s*"[^"]+"\s*:/);
    test.fail(
      true,
      'gap: the 2-day advice alert lives only in the global Alerts tab as text naming the raw tool get_advice; the advice row itself carries no refresh action and the alert offers none - and ST-01 shows the imagery alert can name order_imagery while the 12-order cap makes it permanently un-callable',
    );
    await expect(alerts.getByRole('button', { name: /refresh/i }).first()).toBeVisible();
  });

  test('Using an expired record is warned about or blocked, never silent.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice reads')).toBeVisible();
    await expect(
      office.getByText(/No active advice reads|Expires day \d+|Expiry not published/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an expired advice read only turns its age badge red; nothing warns "you are about to use an expired record" with the expiry date before a call, and the held-code explanation only appears after a refused call',
    );
    await expect(office.getByText(/about to use an expired/i)).toBeVisible();
  });

  test('A record without an expiry or refresh tool shows an honest state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice reads')).toBeVisible();
    await expect(
      office.getByText(/No active advice reads|Expires day \d+|Expiry not published/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a record without an expiry falls back to the inline words "Expiry not published", not a distinct no-expiry state, and no record card says it has no refresh tool; ST-02 also splits the same retained read between get_observation (expired alert) and get_advice (no alert)',
    );
    await expect(office.getByText(/no refresh tool/i).first()).toBeVisible();
  });

  test('No record id, tool name or raw timestamp appears on the shelf or in the drawer; records open by name and dates read as "made day 9, expires day 20".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Desk settings' }).click();
    await expect(office.getByText('Information records')).toBeVisible();
    await expect(
      office.getByRole('textbox', { name: 'Search information records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the record list opens records by raw id in monospace, and dates are split across a "Made" cell and an "Expires" cell rather than the sentence "made day 9, expires day 20"',
    );
    await expect(office.getByText(/made day \d+, expires day \d+/i)).toBeVisible();
  });

  test('The planned-refresh day is bounded and defaulted, the cost is unit-labelled, and the preview shows what is replaced and kept before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: there is no "Plan a refresh" control, so no bounded day picker, no refresh cost and no replaced/kept preview',
    );
    await expect(office.getByText(/plan a refresh/i)).toBeVisible();
  });

  test('The refresh receipt shows made and expiry before -> after, and the status chip returns to Fresh.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no refresh can be run, so there is no before -> after receipt and no Fresh status chip to return to',
    );
    await expect(office.getByText(/before .*after/i).first()).toBeVisible();
  });

  test('An expired record still offers a refresh and warns before use, and history keeps the old copy.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: an expired record has no refresh offer and no history of replaced copies; the advice row only carries a destructive age badge',
    );
    await expect(office.getByText(/kept in history/i)).toBeVisible();
  });

  test('At 360 px the shelf and drawer have no horizontal overflow, targets are 44 px, and axe is clean with the drawer open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    test.fail(
      true,
      'gap: Farm office buttons are 26-32 px tall, below the 44 px target, and no record detail drawer opens from the shelf',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const shortTargets = await page
      .getByRole('dialog', { name: 'Farm office' })
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .filter((button) => button.getBoundingClientRect().height < 44)
          .map((button) => (button.textContent ?? '').trim().slice(0, 40)),
      );
    expect(shortTargets, 'every target is at least 44 px tall').toEqual([]);
  });
});

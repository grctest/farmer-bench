import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Subscription-timeliness farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Records desk subscription shelf, the
 * delivery timeline on the inbox card, the reading receipt and the cash line
 * in the balance sheet.
 *
 * Analysis (Partially supported): The Info desk's Sources tab lists
 * subscription plans and owned terms with expiry, days left and a
 * lag-reduction chip, plus an expiring warning, but there is no delivery
 * timeline, no reading receipt, no cancel or visit action, and no way to
 * compare a paid read with the free one.
 *
 * Results (prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer):
 * 8 stages audited, 7 work, 1 partial (the A/B run was not re-probed);
 * findings 2 low (SUB-01 a zero-cost source is labelled coveredBySubscription
 * with no subscription, SUB-02 subscribe quotes an expiry one day later than
 * the persisted one). The noise multiplier, lag reduction, fee waiver and cash
 * debit are all live.
 */
const prompt = loadPrompt('extra-prompts/information/04-subscription-timeliness-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every delivered reading shows its source, confidence, age and lag.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice reads')).toBeVisible();
    await expect(
      office.getByText(/No active advice reads|confidence/).first(),
      'the inbox shows a read with its confidence or an honest empty state',
    ).toBeVisible();
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(
      office.getByRole('columnheader', { name: 'Lag' }),
      'advisor terms publish a lag column',
    ).toBeVisible();
    // Results (stage 3): each plan publishes its noise multiplier and the
    // source ids it covers, so fidelity is readable before paying.
    await expect(
      office.getByText(/Noise ×\d/).first(),
      'each plan publishes its fidelity multiplier',
    ).toBeVisible();
    test.fail(
      true,
      'gap: an advice row shows source, confidence and age, but its lag is hidden inside the collapsed "Published detail" block, and no subscription delivery timeline pairs produced day, delivered day and lag - advisedLagDays is real but is only published as dueAt/decisionUsableAt (info-advice.ts:750-754)',
    );
    await expect(office.getByText(/produced day \d+, delivered day \d+/i)).toBeVisible();
  });

  test('The subscription and visit fees appear as real cash debits in the balance sheet.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('Subscription shelf')).toBeVisible();
    await expect(
      office.getByText(/\$\d/).first(),
      'a plan publishes its price with a currency unit',
    ).toBeVisible();
    test.fail(
      true,
      'gap: the subscription and visit debits are real ledger entries (payCash, info-economy.ts:515-519; info-advice.ts:627-646), but finance-desk.tsx has no subscription or visit rows, so they are folded into a vague total instead of itemised',
    );
    await office.getByRole('button', { name: 'Money', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Farm office' }).getByText('NAV breakdown')).toBeVisible();
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/subscription|visit fee/i)
        .first(),
    ).toBeVisible();
  });

  test('A subscribed reading that does not change the value is labelled as unchanged, not dressed up.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no reading is ever compared with the free read, so nothing can be labelled "unchanged from the free read"',
    );
    await expect(office.getByText(/unchanged from the free (read|one)/i)).toBeVisible();
  });

  test('Cancelling a plan is a plain action with the final charge visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('Your subscriptions')).toBeVisible();
    test.fail(
      true,
      'gap: the subscription shelf offers only Subscribe - there is no Manage/Cancel control and no final-charge line',
    );
    await expect(office.getByRole('button', { name: /cancel/i }).first()).toBeVisible();
  });

  test('No plan id, report id or raw tool name appears on the shelf, timeline or receipt; plans are picked by card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('Subscription shelf')).toBeVisible();
    test.fail(
      true,
      'gap: the "Your subscriptions" rows print the raw subscription id in monospace (info-desk.tsx:1660) and there is no delivery timeline or receipt where plans are picked by card; SUB-01/SUB-02 show the read metadata is not yet exact either',
    );
    await expect(page.getByRole('dialog', { name: 'Farm office' }).locator('.font-mono')).toHaveCount(0);
    await expect(office.getByText('Delivery timeline')).toBeVisible();
  });

  test('The visit count is bounded and defaulted, the fee is display-only with a currency unit, and the deal (fee, cash after, first delivery) is shown before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('Subscription shelf')).toBeVisible();
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the shelf shows a price with a currency unit, but there is no visit-count input and no preview block with cash after and the first delivery day',
    );
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
  });

  test('A late delivery is badged with the promised and actual day, and the fee is still shown as charged.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no delivery is tracked against a promised day, so a late badge with promised and actual day cannot exist',
    );
    await expect(office.getByText(/promised day \d+.*arrived day \d+/i)).toBeVisible();
  });

  test('A plan with no published lag shows an honest date-only state instead of "0 days".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('Your subscriptions')).toBeVisible();
    const shelfText = await office.getByRole('tabpanel').innerText();
    expect(
      shelfText,
      'a missing lag is never printed as zero days',
    ).not.toMatch(/\blag 0 days\b|\b0 days behind\b/);
    test.fail(
      true,
      'gap: a plan without a published lag prints nothing (or "term not published") - the honest "does not publish a lag, delivery shown as a date" state does not exist',
    );
    await expect(office.getByText(/does not publish a lag|lag not published/i).first()).toBeVisible();
  });

  test('At 360 px the timeline and dialogs have no horizontal overflow, targets are 44 px, and axe is clean with the subscribe dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    test.fail(
      true,
      'gap: Farm office buttons are 26-32 px tall, below the 44 px target, and there is no delivery timeline or subscribe dialog to open',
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

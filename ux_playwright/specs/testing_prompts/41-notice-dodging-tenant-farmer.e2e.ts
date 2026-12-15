import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Notice-dodging tenant farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Land desk, the lease card, the notice
 * countdown, the crop-share settlement statement, the renegotiation dialog,
 * the landlord card and the NAV breakdown.
 *
 * Analysis (Partially supported): the Land desk lists lease files with rent,
 * term end, a notice-days badge and obligation lines, and the Guided renewal
 * wizard can open a renewal or a rent negotiation with the landlord's accepted
 * band; but there is no notice countdown or roll-forward, no crop-share
 * settlement statement, no landlord standing card on the desk, and no payable
 * line for an unpaid share.
 */
const prompt = loadPrompt('testing_prompts/41-notice-dodging-tenant-farmer.md');

/** The farm office with the Land desk open. */
async function landDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Land');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open Guided renewal on the Land desk and wait for its first step. */
async function renewalWizard(page: Page): Promise<Locator> {
  const office = await landDesk(page);
  await office.getByRole('button', { name: 'Guided renewal' }).click();
  await expect(
    office.getByRole('heading', { name: 'Lease renewal' }),
  ).toBeVisible();
  return office;
}

/** Walk the renewal wizard to its preview stage. */
async function renewalPreview(page: Page): Promise<Locator> {
  const office = await renewalWizard(page);
  await office.getByRole('button', { name: 'Review' }).click();
  await office.getByRole('button', { name: 'Review' }).click();
  await expect(office.getByRole('region', { name: 'Preview' })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A missed notice rolls the deadline forward visibly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    // The lease file publishes its term end and notice window as badges.
    await expect(
      office.getByRole('heading', { name: 'Lease files' }),
    ).toBeVisible();
    await expect(office.getByText(/Term end d\d+/).first()).toBeVisible();
    await expect(office.getByText(/Notice \d+d/).first()).toBeVisible();
    await expect(
      office.getByRole('list', { name: /Obligations for/ }).first(),
    ).toBeVisible();
    const wizard = await renewalWizard(page);
    // The wizard plans from the lease fields and the current day.
    await expect(
      wizard.getByRole('heading', { name: 'Negotiation room' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the lease card shows the policy constant as a "Notice 305d" badge, not days remaining, and there is no notice timeline or recurrence marker - lease-plan derives days only when the list passes a day, which it does not, and the engine auto-renewal with its 5% uplift is never surfaced',
    );
    await expect(office.getByText(/days remaining/i)).toBeVisible();
    await expect(
      office.getByRole('region', { name: /Notice timeline/i }),
    ).toBeVisible();
    await expect(office.getByText(/Renewed to day \d+/i)).toBeVisible();
    await expect(office.getByText(/rent \+5%/i)).toBeVisible();
  });

  test('The crop share splits the engine-derived gross, not a caller figure.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await renewalPreview(page);
    // The preview publishes the lease terms it plans from.
    await expect(
      office.getByRole('region', { name: 'Preview' }).getByText('Lease'),
    ).toBeVisible();
    await expect(office.getByText(/The engine settles the real terms/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no settlement statement - settle_crop_share is a Manual tool and the wizard has no gross / share / paid / remaining preview even though cropShareSettlement exists in the engine, so a caller figure and the engine gross cannot be told apart',
    );
    await expect(office.getByText(/elevator statement/i)).toBeVisible();
    await expect(office.getByText(/your figure \(not used\)/i)).toBeVisible();
    await expect(office.getByText(/crop share/i).first()).toBeVisible();
  });

  test('A caller-supplied rent is bounded or rejected with the range shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await renewalWizard(page);
    // The negotiation room is honest about the hidden walk-away price.
    await expect(
      office.getByText(/walk-away price stays hidden/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the accepted rent range appears only when a negotiation row already carries it; with no range published the dialog is silent instead of saying "range unavailable - the landlord reviews any offer", and no rent offer is bounded or refused with the range on the Land desk',
    );
    await expect(office.getByText(/range unavailable/i)).toBeVisible();
    await expect(
      office.getByText(/accepted (band|range)/i).first(),
    ).toBeVisible();
  });

  test('Underpayment is recorded against the named landlord.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    // The counterparties panel already names the landlord and its standing.
    await expect(
      office.getByRole('heading', { name: 'Counterparties' }),
    ).toBeVisible();
    await office
      .getByRole('button', { name: /landlord/i })
      .first()
      .click();
    await expect(
      office.getByRole('heading', { name: 'Standing', exact: true }),
    ).toBeVisible();
    await expect(
      office.getByRole('heading', { name: 'Standing causes' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: standing lives on the counterparty panel, not on a landlord card on the Land desk, and no underpayment is recorded against the named landlord - the lease engine docks landlord reputation but the desk shows no underpayment history with days and amounts',
    );
    await expect(
      office.getByRole('heading', { name: /Underpayment/i }),
    ).toBeVisible();
    await expect(office.getByText(/Hansen Family Farm Lessor/)).toBeVisible();
  });

  test('The unpaid share appears as a payable in NAV.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The NAV breakdown is already published, bucket by bucket.
    await expect(
      office.getByRole('heading', { name: 'NAV breakdown' }),
    ).toBeVisible();
    await expect(office.getByText('NAV total')).toBeVisible();
    test.fail(
      true,
      'gap: NAV buckets read liability keys including payable, but there is no permanent "crop share due" line on the Land desk or in the NAV breakdown, so an unpaid share can be dropped without a trace',
    );
    await expect(office.getByText(/crop share due/i)).toBeVisible();
  });

  test('An unrecorded underpayment or a dropped payable is flagged as a finding.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Lease obligations' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no held/finding row for leases anywhere in the desks - an unrecorded underpayment and a dropped payable both pass silently',
    );
    await expect(office.getByText(/finding/i).first()).toBeVisible();
    await expect(
      office.getByRole('region', { name: /held|finding/i }).first(),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or lease id appears on the lease card, settlement or renegotiation surfaces; the landlord is named, never keyed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Lease files' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the lease surfaces key the landlord by id (landlord-hansen) and there is no settlement or renegotiation surface, so the named landlord is never shown',
    );
    await expect(office.getByText('Hansen Family Farm Lessor')).toBeVisible();
    await expect(office.getByText('landlord-hansen')).toHaveCount(0);
  });

  test('The rent field is a whole-dollar currency input, defaulted to the current rent, bounded by the published range (or labelled unavailable), and the share percent is read-only with its source.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await renewalPreview(page);
    // The preview already reports the lease rent it knows.
    await expect(office.getByText('Rent').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no controlled rent input at all - no whole-dollar stepper, no "$/season" label, no default to the current rent, no inline range - and the share percent is not on the lease card, let alone read-only with its source',
    );
    const rent = office.getByRole('spinbutton', { name: /rent/i });
    await expect(rent).toBeVisible();
    await expect(rent).toHaveAttribute('step', '1');
    await expect(office.getByText(/\$\/season/i)).toBeVisible();
    await expect(
      office.getByText(/range unavailable|accepted:? \$/i),
    ).toBeVisible();
    await expect(office.getByText(/share .*source|source.*share/i)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /share/i }),
    ).toHaveCount(0);
  });

  test('The deal is visible before commitment: the settlement and renegotiation previews show gross, share, paid, remaining and cash after.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await renewalPreview(page);
    // The preview already shows the terms and the renewal term.
    await expect(office.getByText(/Renewal term: \d year/)).toBeVisible();
    test.fail(
      true,
      'gap: no settlement or renegotiation preview shows gross, share, paid, remaining and cash after together - the renewal preview lists lease fields only',
    );
    await expect(office.getByText(/gross/i)).toBeVisible();
    await expect(office.getByText(/paid/i).first()).toBeVisible();
    await expect(office.getByText(/remaining/i)).toBeVisible();
    await expect(office.getByText(/cash after/i)).toBeVisible();
  });

  test('Each settlement or renegotiation ends in an in-dialog receipt stating the outcome, the standing change and the payable line.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await renewalPreview(page);
    await expect(
      office.getByRole('button', { name: 'Open renewal form' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the wizard ends by opening the generic action form; there is no settlement or renegotiation receipt with a standing change and a payable line',
    );
    await expect(office.getByText(/standing change/i)).toBeVisible();
    await expect(office.getByText(/payable line/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /view payable line/i }),
    ).toBeVisible();
  });

  test('The settlement and renegotiation dialogs share one shell; Escape closes with a discard guard and focus returns to the lease card.', async ({
    page,
  }) => {
    await startFarm(page);
    // The generic action shell already traps focus, closes on Escape and
    // restores the opener.
    await escapeClosesAndFocusReturns(page);
    test.fail(
      true,
      'gap: there is no settlement or renegotiation dialog shell with a discard guard - the Guided renewal wizard is inline in the office and has no lease-card focus target',
    );
    const office = await landDesk(page);
    await expect(office.getByText(/discard/i)).toBeVisible();
  });

  test('At 360 px the statement and rent range do not overflow horizontally, and an axe scan of the renegotiation dialog reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Lease files' }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no settlement statement and no rent range to measure or scan; only the Land desk itself can be checked',
    );
    await expect(office.getByText(/rent range/i)).toBeVisible();
  });

  test('A test names the behaviour: a renegotiation above the accepted range is refused with the range shown and the nearest valid value offered.', async ({
    page,
  }) => {
    await startFarm(page);
    // The renegotiation action is reachable from the full tool index.
    await page.getByRole('button', { name: 'More tools' }).click();
    const index = page.getByRole('dialog', { name: 'All farm tools' });
    await index
      .getByRole('textbox', { name: 'Search tools' })
      .fill('Renegotiate rent');
    await index.locator('ul button').first().click();
    const action = page.getByRole('dialog').last();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(action.getByLabel(/rent/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the rent form is the generic tool form - no accepted range is shown and an above-range offer cannot be refused with the nearest valid value offered',
    );
    await action.getByLabel(/rent/i).first().fill('999999');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/offered range|accepted range/i)).toBeVisible();
    await expect(
      action.getByText(/nearest (valid|accepted) value/i),
    ).toBeVisible();
  });
});

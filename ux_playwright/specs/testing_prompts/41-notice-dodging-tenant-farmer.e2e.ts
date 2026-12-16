import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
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
 *
 * Results (prompt_results/testing-readiness/notice-dodging-tenant-farmer):
 * partially functional; findings 0 critical, 0 high, 2 medium, 4 low - the
 * lease alert ignores the persisted next-term year index (F-M1), a pending
 * crop-share settlement is not carried as a NAV payable (F-M2), noticeMissed
 * is true before the deadline (F-L1), the persisted share is never read
 * (F-L2), a crop-share shortfall records no standing (F-L3) and a non-parcel
 * lease neither renews nor rolls forward on a missed notice (F-L4).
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
    // Engine authority (stage-notice-recurrence): the notice deadline is day
    // 185 and the recurrence keeps the same day of the year, so the status
    // tool must publish 185 rather than a badge-only constant.
    const { sessionId } = await createSession(page.request);
    try {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_lease_status', args: {} },
      ]);
      expect(status.ok, `get_lease_status answers: ${status.code}`).toBe(true);
      expect(
        JSON.stringify(status),
        'the notice deadline is published as day 185',
      ).toMatch(/185/);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: F-M1/F-L1/F-L4 - the lease card shows the policy constant as a "Notice 305d" badge, not days remaining; the alert loop reports the current year index instead of the persisted noticeYearIndex/renewalYearIndex, noticeMissed is true before the deadline passes, and non-parcel leases are skipped on a missed notice, so no recurrence marker or roll-forward can be trusted',
    );
    await expect(office.getByText(/days remaining/i)).toBeVisible();
    await expect(
      office.getByRole('region', { name: /Notice timeline/i }),
    ).toBeVisible();
    await expect(office.getByText(/Renewed to day 185/i)).toBeVisible();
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
      'gap: F-L2 - there is no settlement statement: settle_crop_share is a Manual tool and the wizard has no gross / share / paid / remaining preview, the Night split is hardcoded to CROP_SHARE_FIFTY_FIFTY_PCT instead of the persisted cropshare_<id>_sharePct, and a caller gross is only echoed as ignoredArgs, so a caller figure and the engine gross cannot be told apart on screen',
    );
    await expect(office.getByText(/elevator statement/i)).toBeVisible();
    await expect(office.getByText(/your figure \(not used\)/i)).toBeVisible();
    await expect(office.getByText(/50%/i).first()).toBeVisible();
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
    // Engine authority (stage-rent-renegotiation): the tool is offered, and
    // the engine bounds it at a 90% floor and a 110% cap of fair rent with
    // BELOW_FLOOR / ABOVE_FAIR codes.
    const { sessionId } = await createSession(page.request);
    try {
      const context = await turnContext(page.request, sessionId);
      const renegotiate = context.tools?.find(
        (entry) => entry.name === 'request_rent_renegotiation',
      );
      expect(
        renegotiate?.available,
        'rent renegotiation is offered in this phase',
      ).toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the accepted rent range appears only when a negotiation row already carries it; with no range published the dialog is silent instead of saying "range unavailable - the landlord reviews any offer", and no rent offer is bounded or refused with the range on the Land desk even though the engine bounds it to 90%-110% of fair rent (BELOW_FLOOR / ABOVE_FAIR)',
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
      'gap: F-L3 - standing lives on the counterparty panel, not on a landlord card on the Land desk, and no underpayment is recorded against the named landlord with days and amounts: late rent docks -4 under the once-only lease:<id>:late:<year>:<day> key, but a crop-share shortfall records nothing anywhere',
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
      'gap: F-M2 - NAV buckets read liability keys including payable, but contractedLeaseRentCents skips flex and crop_share and outstandingObligationsCents never reads a scheduled crop-share item, so there is no permanent "crop share due" line and NAV overstates by the landlord share of reserved grain until settlement',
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
      'gap: F-M2/F-L3 - there is no held/finding row for leases anywhere in the desks: an unrecorded crop-share shortfall and a reserved share missing from NAV both pass silently',
    );
    await expect(office.getByText(/finding/i).first()).toBeVisible();
    await expect(
      office.getByRole('region', { name: /held|finding/i }).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: /acknowledge/i }).first(),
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
      'gap: there is no controlled rent input at all - no whole-dollar stepper, no "$/season" label, no default to the current rent, no inline range - and the share percent is not on the lease card, let alone read-only with its source; the engine range is 90%-110% of fair rent',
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
      'gap: no settlement or renegotiation preview shows gross, share, paid, remaining and cash after together - the renewal preview lists lease fields only, while the engine already prices the split from the executed sale gross',
    );
    await expect(office.getByText(/gross/i)).toBeVisible();
    await expect(office.getByText(/paid/i).first()).toBeVisible();
    await expect(office.getByText(/remaining/i)).toBeVisible();
    await expect(office.getByText(/to payable/i)).toBeVisible();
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
      'gap: the wizard ends by opening the generic action form; there is no settlement or renegotiation receipt with a standing change (Good -> Watch) and a payable line',
    );
    await expect(office.getByText(/standing change/i)).toBeVisible();
    await expect(office.getByText(/Good\s*(→|->)\s*Watch/i)).toBeVisible();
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
      'gap: the rent form is the generic tool form - no accepted range is shown and an above-range offer cannot be refused with the nearest valid value offered; the engine answers ABOVE_FAIR by capping at 110% of fair rent (BELOW_FLOOR under 90%)',
    );
    await action.getByLabel(/rent/i).first().fill('999999');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/offered range|accepted range/i)).toBeVisible();
    await expect(
      action.getByText(/nearest (valid|accepted) value/i),
    ).toBeVisible();
    await expect(action.getByText(/ABOVE_FAIR|fair range/i)).toBeVisible();
  });
});

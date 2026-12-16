import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Rumour-reliability farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Town board card in the inbox, the event
 * calendar chip on the day planner, the knowledge-flag shelf on the farm desk,
 * and the field risk card.
 *
 * Analysis (Partially supported): The Town board already ranks rumours by a
 * published reliability band with a word, dots and a percentage, names the
 * speaker and age, and shows events and knowledge flags, but there is no
 * measured track record, no confirm/contradict action, and a knowledge flag
 * cannot change a field risk or a work order.
 *
 * Results (prompt_results/agent-extra-readiness/information/rumour-reliability-farmer):
 * 8 stages audited, 4 work (one only on the surface: the truth draw is
 * bypassable via the published seed), 4 partial; findings 2 medium (RR-01
 * flags feed advice precision only, RR-02 price-rumour truth draw recomputable
 * from the seed), 3 low.
 */
const prompt = loadPrompt('extra-prompts/information/02-rumour-reliability-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every rumour row shows its speaker, reliability tag and age.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const board = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Town board' })
      .first();
    await expect(board.getByText('Town board')).toBeVisible();
    const rows = board.locator('li[aria-label*=" rumour, "]');
    await expect(rows.first(), 'the board publishes at least one rumour').toBeVisible();
    for (const row of await rows.all()) {
      // info-desk.tsx:796 - "speaker, tag rumour, band word, age".
      await expect(row).toHaveAttribute(
        'aria-label',
        /^.+?, .+? rumour, .+?, (\d+ days old|age not published)$/,
      );
      await expect(
        row
          .getByText(
            /usually right|often right|hit or miss|often wrong|guessy|reliability not published/,
          )
          .first(),
        'the reliability tag is a word, not a colour',
      ).toBeVisible();
      // Results (stage 1): every RumourItem publishes reliability and the
      // calibratedReliability alias plus observedDay/claimDay (info-network.ts
      // RumourItem 192-217), with claimDay 1-4 days behind observation
      // (357-372). The row must show the band as a published band and the age
      // in words, never the draw.
      await expect(
        row.getByText(/\d+% published band|reliability not published/),
        'the numeric band is labelled as published, not measured',
      ).toBeVisible();
      await expect(
        row.getByText(/claim (is fresh|about \d+ days old)|age not published/),
        'the age chip states the claim age in words',
      ).toBeVisible();
      await expect(
        row,
        'the evidence draw behind the band is never shown',
      ).not.toContainText(/evidenceStrength|evidence strength/i);
    }
  });

  test('Attending an event grants a flag that is visible on the shelf and changes a risk or work-order recommendation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const board = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Town board' })
      .first();
    await expect(board.getByText('Event calendar')).toBeVisible();
    const events = board.locator('li').filter({ hasText: /Grants/ });
    await expect(events.first(), 'the town publishes at least one event').toBeVisible();
    await expect(
      events.first().getByText(/Grants (the .* flag|no knowledge flag)/),
      'the event card names the flag it grants',
    ).toBeVisible();
    // Results (stage 5): FARM_EVENT_OFFERS carries a phase, owner hours and a
    // fee per event (info-network.ts:595-631); the card publishes all three.
    await expect(
      events.first().getByText(/morning|afternoon|evening/),
      'the event card names the phase it needs',
    ).toBeVisible();
    await expect(events.first().getByText(/\d+ h/)).toBeVisible();
    await expect(events.first().getByText(/free|\$\d/)).toBeVisible();
    await expect(board.getByText('Knowledge-flag shelf')).toBeVisible();
    await expect(
      board.getByText(/No knowledge flags yet\. Attend an event to earn one\./),
      'the shelf is an honest empty state before any event',
    ).toBeVisible();
    test.fail(
      true,
      'gap: RR-01 - knowledgeFlagReduction only feeds advice fidelity (info-advice.ts:566); the Field risk section says "No knowledge flag changes these bands today" and no work-order recommendation reads a flag',
    );
    await expect(board.getByText(/because you know/i)).toBeVisible();
  });

  test("A rumour's outcome (confirmed or contradicted) updates the speaker's track record.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const board = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Town board' })
      .first();
    // The board is honest today: it says no outcome exists instead of a zero.
    await expect(
      board.getByText(/No outcome has been recorded for this speaker yet/).first(),
    ).toBeVisible();
    // Report: the projection hard-sets trackRecord 'not-recorded' and
    // reliabilityBasis 'published-tag-band' (info-network.ts:799-800); the
    // board must say that instead of inventing a hit rate.
    await expect(board.getByText('hit rate not published').first()).toBeVisible();
    test.fail(
      true,
      "gap: no rumour-outcome tool exists - every town-board row publishes trackRecord 'not-recorded' and the board has no confirmed/contradicted control",
    );
    await expect(
      board.getByRole('button', { name: /confirm|contradict/i }).first(),
    ).toBeVisible();
  });

  test('No screen shows a hidden wildlife or pest draw behind a rumour.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const board = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Town board' })
      .first();
    await expect(
      board.getByText('Tags are published bands, never a hidden draw.'),
    ).toBeVisible();
    await expect(
      board.getByText(/Reliability is based on past rumours for this kind of tip, not a promise/),
    ).toBeVisible();
    for (const row of await board.locator('li[aria-label*=" rumour, "]').all()) {
      const text = await row.innerText();
      expect(
        text,
        'a rumour row never carries the seeded pressure or pest draw',
      ).not.toMatch(/hidden draw|raw pressure|seeded draw|true pressure/i);
    }
    // Results (stage 3, RR-02): the price-claim truth draw is a stateless hash
    // of the published run seed, so the one thing the surface must not leak is
    // the seed or the draw itself.
    const boardText = await board.innerText();
    expect(
      boardText,
      'the board never publishes the run seed or the truth draw',
    ).not.toMatch(/seed\s*[:=]?\s*\d|evidence strength|truth draw/i);
  });

  test('No speaker, rumour, flag or event id appears on a player surface; cards read by name, claim and tag.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const board = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Town board' })
      .first();
    const rows = board.locator('li[aria-label*=" rumour, "]');
    await expect(rows.first()).toBeVisible();
    // The claim is a sentence, not a payload.
    await expect(board.getByText(/It is a rumour, not a quote/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the claim sentence prints the raw subject id ("Word is <subjectId> may go up ...") instead of a crop or market name, and event and flag cards are titled from their ids',
    );
    for (const row of await rows.all()) {
      const label = await row.getAttribute('aria-label');
      expect(
        label,
        'the speaker and tag are read by name, never as their raw ids',
      ).not.toMatch(/\b[a-z]+(?:_[a-z0-9]+)+\b/);
      const text = await row.innerText();
      expect(
        text,
        'a rumour card reads by speaker, claim and tag, never a raw id',
      ).not.toMatch(/\b[a-z]+(?:_[a-z0-9]+)+\b/);
    }
  });

  test("The event's evening and cash cost are unit-labelled and previewed before attendance, and the granted flag appears in a receipt afterwards.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const board = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Town board' })
      .first();
    const event = board.locator('li').filter({ hasText: /Grants/ }).first();
    await expect(event).toBeVisible();
    await expect(event.getByText(/\d+ h/), 'the evening carries its hours unit').toBeVisible();
    await expect(
      event.getByText(/free|\$\d/),
      'the cash cost carries its currency unit',
    ).toBeVisible();
    await expect(
      event.getByText(/morning|afternoon|evening/),
      'the event card names the phase the hours and fee buy',
    ).toBeVisible();
    test.fail(
      true,
      "gap: the event card shows hours and fee, but the attend action has no deal block in its preview (action-summary.ts:470-487 has no attend_event case) and no receipt names the granted flag afterwards ('evening spent' or 'no new knowledge' is never rendered)",
    );
    await expect(office.getByText(/evening spent|no new knowledge/i).first()).toBeVisible();
  });

  test("A flag's field picker offers only fields the flag affects and says why the others are greyed out.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const board = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Town board' })
      .first();
    await expect(board.getByText('Knowledge-flag shelf')).toBeVisible();
    // Results (stage 6, RR-01): a held flag has exactly one live consumer,
    // advice fidelity; the field risk card says so instead of faking an effect.
    await expect(
      board.getByText(/No knowledge flag changes these bands today/),
      'the field risk card states that a flag-adjusted band is not published',
    ).toBeVisible();
    test.fail(
      true,
      'gap: RR-01 - the knowledge-flag shelf is a read-only list with no field picker, and adjustedRiskRate is only read by advice fidelity, so no field can be offered or greyed with a reason',
    );
    await expect(board.getByRole('combobox', { name: /field/i }).first()).toBeVisible();
  });

  test('A speaker without a track record, and a rumour without a truth rate, show honest states instead of zeros.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const board = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Town board' })
      .first();
    await expect(board.getByText('hit rate not published').first()).toBeVisible();
    await expect(
      board.getByText(/the tag is the published band for this kind of tip/).first(),
    ).toBeVisible();
    // Results (stage 3): a band is a published reliability, and `confidence`
    // is the band times a draw (info-network.ts:235-262) - neither may be
    // dressed up as a measured hit rate or a certainty.
    const boardText = await board.innerText();
    expect(boardText, 'a missing truth rate is never printed as 100%').not.toMatch(
      /100% (published band|hit rate)/,
    );
    expect(
      boardText,
      'the draw-based confidence field is never shown as a hit rate',
    ).not.toMatch(/confidence|calibrated reliability|evidence strength/i);
  });

  test('At 360 px the board and event dialog have no horizontal overflow, targets are 44 px, and axe is clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    test.fail(
      true,
      'gap: the board, shelf and event cards render 26-32 px controls, below the 44 px target, and no event dialog can be opened to measure',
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

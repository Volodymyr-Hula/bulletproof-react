import { http, HttpResponse } from 'msw';

import { env } from '@/config/env';
import { server } from '@/testing/mocks/server';
import {
  renderApp,
  screen,
  userEvent,
  waitFor,
  within,
} from '@/testing/test-utils';

import { CreateComment } from '../create-comment';

const DISCUSSION_ID = 'discussion-1';
const LIMIT_MESSAGE = 'Comment can be at most 500 characters';

const recordCommentRequests = () => {
  const requests: unknown[] = [];

  server.use(
    http.post(`${env.API_URL}/comments`, async ({ request }) => {
      requests.push(await request.json());
      return HttpResponse.json({});
    }),
  );

  return requests;
};

const openDrawer = async () => {
  await userEvent.click(
    screen.getByRole('button', { name: /create comment/i }),
  );

  const drawer = await screen.findByRole('dialog', { name: /create comment/i });

  return {
    drawer,
    field: within(drawer).getByRole('textbox'),
    submit: within(drawer).getByRole('button', { name: /submit/i }),
  };
};

const renderCreateComment = async () => {
  await renderApp(<CreateComment discussionId={DISCUSSION_ID} />);

  return openDrawer();
};

const paste = async (field: HTMLElement, text: string) => {
  await userEvent.click(field);
  await userEvent.paste(text);
};

test('should show an empty counter that describes the body field and reset it when reopened', async () => {
  const { drawer, field } = await renderCreateComment();

  expect(field).toHaveValue('');
  expect(field).toHaveAccessibleName('Body');
  expect(field).toHaveAccessibleDescription('0 of 500 characters used');
  expect(
    within(drawer).getByText('0 of 500 characters used'),
  ).toBeInTheDocument();

  await userEvent.type(field, 'Hello');
  expect(field).toHaveAccessibleDescription('5 of 500 characters used');

  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(drawer).not.toBeInTheDocument());

  const reopened = await openDrawer();

  expect(reopened.field).toHaveValue('');
  expect(reopened.field).toHaveAccessibleDescription(
    '0 of 500 characters used',
  );
});

test('should flag the comment only while it is longer than 500 characters', async () => {
  const { drawer, field } = await renderCreateComment();

  await paste(field, 'a'.repeat(500));

  const counter = within(drawer).getByText('500 of 500 characters used');
  expect(counter).not.toHaveClass('text-red-500');
  expect(within(drawer).queryByRole('alert')).not.toBeInTheDocument();

  await userEvent.type(field, 'b');

  const alert = within(drawer).getByRole('alert');
  expect(alert).toHaveTextContent(LIMIT_MESSAGE);
  expect(alert).toHaveAccessibleName(LIMIT_MESSAGE);
  expect(counter).toHaveTextContent('501 of 500 characters used');
  expect(counter).toHaveClass('text-red-500');
  expect(field).toHaveAccessibleName('Body');
  expect(field).toHaveAccessibleDescription('501 of 500 characters used');

  // the counter must not be a live region, otherwise every keystroke is read out
  expect(counter).not.toHaveAttribute('aria-live');
  expect(counter).not.toHaveAttribute('role');

  await userEvent.type(field, 'c');

  // the same node with the same content is not announced a second time
  expect(within(drawer).getByRole('alert')).toBe(alert);
  expect(alert).toHaveTextContent(LIMIT_MESSAGE);
  expect(counter).toHaveTextContent('502 of 500 characters used');

  await userEvent.type(field, '{Backspace}{Backspace}');

  expect(within(drawer).queryByRole('alert')).not.toBeInTheDocument();
  expect(counter).toHaveTextContent('500 of 500 characters used');
  expect(counter).not.toHaveClass('text-red-500');
});

test('should count spaces, line breaks and UTF-16 code units', async () => {
  const { drawer, field } = await renderCreateComment();

  await paste(field, 'a b\nc');

  expect(field).toHaveAccessibleDescription('5 of 500 characters used');

  await userEvent.clear(field);
  // 250 visible characters, two code units each
  await paste(field, '😀'.repeat(250));

  expect(field).toHaveAccessibleDescription('500 of 500 characters used');
  expect(within(drawer).queryByRole('alert')).not.toBeInTheDocument();

  await paste(field, '😀');

  expect(field).toHaveAccessibleDescription('502 of 500 characters used');
  expect(within(drawer).getByRole('alert')).toHaveTextContent(LIMIT_MESSAGE);
});

test('should keep all of a too long comment and not send it', async () => {
  const requests = recordCommentRequests();
  const { drawer, field, submit } = await renderCreateComment();
  const tooLong = 'a'.repeat(501);

  await paste(field, tooLong);

  expect(field).toHaveValue(tooLong);
  expect(submit).toBeEnabled();

  await userEvent.click(submit);

  expect(drawer).toBeInTheDocument();
  expect(field).toHaveValue(tooLong);
  expect(within(drawer).getAllByRole('alert')).toHaveLength(1);
  expect(within(drawer).getByRole('alert')).toHaveTextContent(LIMIT_MESSAGE);

  const veryLong = 'b'.repeat(10_000);
  await userEvent.clear(field);
  await paste(field, veryLong);

  expect(field).toHaveValue(veryLong);
  expect(field).toHaveAccessibleDescription('10000 of 500 characters used');

  await userEvent.click(submit);

  expect(drawer).toBeInTheDocument();
  expect(field).toHaveValue(veryLong);

  // a valid submit afterwards must be the only request that ever reached the API
  await userEvent.clear(field);
  await paste(field, 'Short enough');
  await userEvent.click(submit);
  await waitFor(() => expect(drawer).not.toBeInTheDocument());

  expect(requests).toEqual([
    { discussionId: DISCUSSION_ID, body: 'Short enough' },
  ]);
});

test('should remove the limit message when a rejected comment is shortened', async () => {
  const { drawer, field, submit } = await renderCreateComment();

  await paste(field, 'a'.repeat(501));
  await userEvent.click(submit);

  // a rejected submit moves focus back to the invalid field
  await waitFor(() => expect(field).toHaveFocus());
  expect(within(drawer).getByRole('alert')).toHaveTextContent(LIMIT_MESSAGE);

  await userEvent.type(field, '{Backspace}');

  expect(field).toHaveAccessibleDescription('500 of 500 characters used');
  await waitFor(() =>
    expect(within(drawer).queryByRole('alert')).not.toBeInTheDocument(),
  );
});

test.each([
  {
    description: 'a comment of exactly 500 characters',
    body: `  first line\n${'a'.repeat(485)}  `,
  },
  { description: 'a whitespace-only comment', body: '  \n  ' },
])('should send $description unchanged and close', async ({ body }) => {
  const requests = recordCommentRequests();
  const { drawer, field, submit } = await renderCreateComment();

  await paste(field, body);
  await userEvent.click(submit);

  await waitFor(() => expect(drawer).not.toBeInTheDocument());
  expect(requests).toEqual([{ discussionId: DISCUSSION_ID, body }]);
});

test('should keep the drawer open with the text when the request fails', async () => {
  server.use(
    http.post(`${env.API_URL}/comments`, () =>
      HttpResponse.json({ message: 'Comment store is down' }, { status: 500 }),
    ),
  );
  const { drawer, field, submit } = await renderCreateComment();

  await paste(field, 'Please keep me');
  await userEvent.click(submit);

  const notification = await screen.findByRole('alert', { name: 'Error' });
  expect(notification).toHaveTextContent('Comment store is down');
  await waitFor(() => expect(submit).toBeEnabled());

  expect(drawer).toBeInTheDocument();
  expect(field).toHaveValue('Please keep me');
});

test('should show "Required" only after an empty comment is submitted', async () => {
  const requests = recordCommentRequests();
  const { drawer, field, submit } = await renderCreateComment();

  await userEvent.type(field, 'abc');
  await userEvent.clear(field);

  expect(within(drawer).queryByRole('alert')).not.toBeInTheDocument();

  await userEvent.click(submit);

  expect(await within(drawer).findByRole('alert')).toHaveTextContent(
    'Required',
  );
  expect(drawer).toBeInTheDocument();

  // a valid submit afterwards must be the only request that ever reached the API
  await userEvent.type(field, 'ok');
  await userEvent.click(submit);
  await waitFor(() => expect(drawer).not.toBeInTheDocument());

  expect(requests).toEqual([{ discussionId: DISCUSSION_ID, body: 'ok' }]);
});

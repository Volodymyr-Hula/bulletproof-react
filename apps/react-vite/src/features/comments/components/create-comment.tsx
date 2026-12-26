import { Plus } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { Form, FormDrawer, Textarea } from '@/components/ui/form';
import { useNotifications } from '@/components/ui/notifications';
import { cn } from '@/utils/cn';

import {
  useCreateComment,
  createCommentInputSchema,
  MAX_COMMENT_LENGTH,
  COMMENT_TOO_LONG_MESSAGE,
} from '../api/create-comment';

type CreateCommentProps = {
  discussionId: string;
};

export const CreateComment = ({ discussionId }: CreateCommentProps) => {
  const { addNotification } = useNotifications();
  const counterId = React.useId();
  const createCommentMutation = useCreateComment({
    discussionId,
    mutationConfig: {
      onSuccess: () => {
        addNotification({
          type: 'success',
          title: 'Comment Created',
        });
      },
    },
  });

  return (
    <FormDrawer
      isDone={createCommentMutation.isSuccess}
      triggerButton={
        <Button size="sm" icon={<Plus className="size-4" />}>
          Create Comment
        </Button>
      }
      title="Create Comment"
      submitButton={
        <Button
          isLoading={createCommentMutation.isPending}
          form="create-comment"
          type="submit"
          size="sm"
          disabled={createCommentMutation.isPending}
        >
          Submit
        </Button>
      }
    >
      <Form
        id="create-comment"
        onSubmit={(values) => {
          createCommentMutation.mutate({
            data: values,
          });
        }}
        schema={createCommentInputSchema}
        options={{
          defaultValues: {
            body: '',
            discussionId: discussionId,
          },
        }}
      >
        {({ register, formState, watch }) => {
          const commentLength = watch('body').length;
          const isOverLimit = commentLength > MAX_COMMENT_LENGTH;

          return (
            <div>
              <Textarea
                label="Body"
                error={
                  isOverLimit
                    ? { type: 'too_big', message: COMMENT_TOO_LONG_MESSAGE }
                    : formState.errors['body']
                }
                registration={register('body')}
                aria-describedby={counterId}
              />
              <p
                id={counterId}
                className={cn(
                  'mt-1 text-sm',
                  isOverLimit ? 'text-red-500' : 'text-muted-foreground',
                )}
              >
                {commentLength} of {MAX_COMMENT_LENGTH} characters used
              </p>
            </div>
          );
        }}
      </Form>
    </FormDrawer>
  );
};

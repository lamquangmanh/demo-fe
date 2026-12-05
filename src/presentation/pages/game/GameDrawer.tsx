'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'next-i18next';
import { Alert, Box, Button, Drawer, IconButton, Stack, TextField, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import type { GameFieldsFragment } from '@/infrastructure/graphql/generated';

export type GameFormValues = {
  name: string;
  slug: string;
  summary: string;
  buildKey: string;
  displayOrder: number;
};

type Props = {
  open: boolean;
  game: GameFieldsFragment | null;
  onClose: () => void;
  onSave: (values: GameFormValues) => Promise<void>;
};

export default function GameDrawer({ open, game, onClose, onSave }: Props) {
  const { t } = useTranslation('common');
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<GameFormValues>();

  useEffect(() => {
    if (open) reset({
      name: game?.name ?? '',
      slug: game?.slug ?? '',
      summary: game?.summary ?? '',
      buildKey: game?.buildKey ?? '',
      displayOrder: game?.displayOrder ?? 0,
    });
  }, [open, game, reset]);

  const submit = handleSubmit(async (values) => {
    try {
      await onSave(values);
    } catch (error: unknown) {
      setError('root', { message: error instanceof Error ? error.message : t('game.requestFailed') });
    }
  });

  return (
    <Drawer anchor="right" open={open} onClose={() => { if (!isSubmitting) onClose(); }}>
      <Box sx={{ width: { xs: '100vw', sm: 400 }, height: '100%', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="h6">{t(game ? 'game.editTitle' : 'game.createTitle')}</Typography>
          <IconButton aria-label={t('table.filter.cancel')} onClick={onClose} disabled={isSubmitting}><CloseIcon /></IconButton>
        </Box>
        <Box component="form" id="game-form" onSubmit={submit} sx={{ flex: 1, p: 3, overflow: 'auto' }}>
          <Stack spacing={3}>
            {errors.root && <Alert severity="error">{errors.root.message}</Alert>}
            <TextField label={t('game.name')} error={!!errors.name} helperText={errors.name?.message}
              {...register('name', { validate: (value) => !!value.trim() || t('game.required'), maxLength: { value: 120, message: t('game.nameLimit') } })} />
            <TextField label={t('game.slug')} disabled={!!game} error={!!errors.slug} helperText={game ? t('game.immutableSlug') : errors.slug?.message}
              {...register('slug', { required: t('game.required'), maxLength: { value: 80, message: t('game.slugInvalid') }, pattern: { value: /^[a-z0-9]+(?:-[a-z0-9]+)*$/, message: t('game.slugInvalid') } })} />
            <TextField label={t('game.summary')} multiline minRows={3} error={!!errors.summary} helperText={errors.summary?.message}
              {...register('summary', { maxLength: { value: 500, message: t('game.summaryLimit') } })} />
            <TextField label={t('game.buildKey')} error={!!errors.buildKey} helperText={errors.buildKey?.message ?? t('game.buildHint')}
              {...register('buildKey', { validate: (value) => value === '' || /^[a-f0-9]{64}$/.test(value) || t('game.buildInvalid') })} />
            <TextField label={t('game.displayOrder')} type="number" error={!!errors.displayOrder} helperText={errors.displayOrder?.message}
              {...register('displayOrder', { valueAsNumber: true, validate: (value) => Number.isInteger(value) && value >= 0 && value <= 2147483647 || t('game.orderInvalid') })} />
          </Stack>
        </Box>
        <Stack direction="row" spacing={2} sx={{ p: 2, justifyContent: 'flex-end', borderTop: 1, borderColor: 'divider' }}>
          <Button variant="outlined" disabled={isSubmitting} onClick={onClose}>{t('table.filter.cancel')}</Button>
          <Button variant="contained" type="submit" form="game-form" disabled={isSubmitting}>{t('game.save')}</Button>
        </Stack>
      </Box>
    </Drawer>
  );
}

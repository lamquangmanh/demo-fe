'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'next-i18next';
import { Alert, Box, Button, Checkbox, Drawer, FormControlLabel, IconButton, Stack, TextField, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

export type ParentValues = { name: string; description: string; active: boolean };
type Props = {
  open: boolean;
  initial?: ParentValues;
  onClose: () => void;
  onSave: (values: ParentValues) => Promise<void>;
};

export default function ParentDrawer({ open, initial, onClose, onSave }: Props) {
  const { t } = useTranslation('common');
  const { register, reset, handleSubmit, setError, watch, formState: { errors, isSubmitting } } = useForm<ParentValues>();
  useEffect(() => {
    if (open) reset(initial ?? { name: '', description: '', active: true });
  }, [open, initial, reset]);
  const submit = handleSubmit(async (values) => {
    try { await onSave(values); }
    catch (cause: unknown) { setError('root', { message: cause instanceof Error ? cause.message : t('menu.saveFailed') }); }
  });
  return (
    <Drawer anchor="right" open={open} onClose={() => { if (!isSubmitting) onClose(); }}>
      <Box sx={{ width: { xs: '100vw', sm: 400 }, height: '100%', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="h6">{t(initial ? 'menu.editParent' : 'menu.addParent')}</Typography>
          <IconButton aria-label={t('table.filter.cancel')} onClick={onClose} disabled={isSubmitting}><CloseIcon /></IconButton>
        </Box>
        <Box component="form" id="menu-parent-form" onSubmit={submit} sx={{ flex: 1, p: 3, overflow: 'auto' }}>
          <Stack spacing={3}>
            {errors.root && <Alert severity="error">{errors.root.message}</Alert>}
            <TextField label={t('menu.name')} error={!!errors.name} helperText={errors.name?.message}
              {...register('name', { validate: (value) => !value.trim() ? t('menu.required') : Array.from(value).length <= 100 || t('menu.nameLimit') })} />
            <TextField label={t('menu.description')} multiline minRows={4} error={!!errors.description} helperText={errors.description?.message}
              {...register('description', { validate: (value) => Array.from(value).length <= 500 || t('menu.descriptionLimit') })} />
            <FormControlLabel label={t('menu.active')} control={<Checkbox checked={watch('active') ?? true} {...register('active')} />} />
          </Stack>
        </Box>
        <Stack direction="row" spacing={2} sx={{ p: 2, justifyContent: 'flex-end', borderTop: 1, borderColor: 'divider' }}>
          <Button variant="outlined" disabled={isSubmitting} onClick={onClose}>{t('table.filter.cancel')}</Button>
          <Button variant="contained" type="submit" form="menu-parent-form" disabled={isSubmitting}>{t('menu.save')}</Button>
        </Stack>
      </Box>
    </Drawer>
  );
}

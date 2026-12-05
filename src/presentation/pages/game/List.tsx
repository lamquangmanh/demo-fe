'use client';

import { useState } from 'react';
import { useTranslation } from 'next-i18next';
import { Alert, Box, Button, Card, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import PublishIcon from '@mui/icons-material/Publish';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import type { ColumnDef } from '@tanstack/react-table';
import { TableBasic } from '@/presentation/components/molecules/table';
import {
  GameFieldsFragment, useAdminGamesPageQuery,
  useCreateGameMutation, useUpdateGameMutation, useDeleteGameMutation,
  useSetGamePublicationMutation, useGetPermissionsByUserQuery,
} from '@/infrastructure/graphql/generated';
import GameDrawer, { GameFormValues } from './GameDrawer';

export default function GameList() {
  const { t } = useTranslation('common');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [filters, setFilters] = useState({ search: '', status: '' });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<GameFieldsFragment | null>(null);
  const [deleting, setDeleting] = useState<GameFieldsFragment | null>(null);
  const [operationError, setOperationError] = useState('');
  const permissions = useGetPermissionsByUserQuery({ fetchPolicy: 'no-cache' });
  const allowed = (method: string) => permissions.data?.getPermissionsByUser.permissions.some(
    (permission) => permission.requestType === 'GRAPHQL' && permission.method === method,
  ) ?? false;
  const list = useAdminGamesPageQuery({
    variables: { ...filters, page, limit },
    fetchPolicy: 'no-cache',
    skip: !allowed('adminGames'),
  });
  const [create, creating] = useCreateGameMutation();
  const [update, updating] = useUpdateGameMutation();
  const [remove, removing] = useDeleteGameMutation();
  const [publish, publishing] = useSetGamePublicationMutation();
  const busy = creating.loading || updating.loading || removing.loading || publishing.loading;
  const data = list.error ? undefined : list.data?.adminGamesPage;
  const errorMessage = operationError || permissions.error?.message || list.error?.message;

  const reload = async () => {
    try {
      setOperationError('');
      await Promise.all([
        permissions.refetch(),
        ...(allowed('adminGames') ? [list.refetch()] : []),
      ]);
    } catch (error: unknown) {
      setOperationError(error instanceof Error ? error.message : t('game.requestFailed'));
    }
  };

  const save = async (values: GameFormValues) => {
    if (editing) {
      await update({ variables: { input: {
        name: values.name, summary: values.summary, buildKey: values.buildKey,
        displayOrder: values.displayOrder, gameId: editing.gameId, expectedRevision: editing.revision,
      } } });
    } else {
      await create({ variables: { input: values } });
    }
    setDrawerOpen(false);
    await reload();
  };

  const changePublication = async (game: GameFieldsFragment) => {
    try {
      setOperationError('');
      await publish({ variables: { gameId: game.gameId, revision: game.revision, published: game.status !== 'PUBLISHED' } });
      await reload();
    } catch (error: unknown) {
      setOperationError(error instanceof Error ? error.message : t('game.requestFailed'));
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      setOperationError('');
      const result = await remove({ variables: { gameId: deleting.gameId, revision: deleting.revision } });
      if (!result.data?.deleteGame) throw new Error(t('game.requestFailed'));
      setDeleting(null);
      if (data?.items.length === 1 && page > 1) setPage(page - 1);
      else await reload();
    } catch (error: unknown) {
      setOperationError(error instanceof Error ? error.message : t('game.requestFailed'));
    }
  };

  const columns: ColumnDef<GameFieldsFragment>[] = [
    { accessorKey: 'name', header: t('game.name'), size: 200 },
    { accessorKey: 'slug', header: t('game.slug'), size: 180 },
    { accessorKey: 'summary', header: t('game.summary'), size: 260 },
    { accessorKey: 'displayOrder', header: t('game.displayOrder'), size: 120 },
    { accessorKey: 'status', header: t('game.status'), size: 120, cell: ({ row }) => t(row.original.status === 'PUBLISHED' ? 'game.published' : 'game.draft') },
    {
      id: 'actions', header: t('game.actions'), size: 160,
      cell: ({ row }) => (
        <Box sx={{ display: 'flex', gap: 1 }}>
          {allowed('updateGame') && <IconButton disabled={busy} aria-label={t('table.editButton')} color="primary" size="small"
            onClick={() => { setEditing(row.original); setDrawerOpen(true); }}><EditIcon fontSize="small" /></IconButton>}
          {allowed('setGamePublication') && <IconButton disabled={busy} aria-label={t(row.original.status === 'PUBLISHED' ? 'game.hide' : 'game.publish')} color="primary" size="small"
            onClick={() => void changePublication(row.original)}>
            {row.original.status === 'PUBLISHED' ? <VisibilityOffIcon fontSize="small" /> : <PublishIcon fontSize="small" />}
          </IconButton>}
          {allowed('deleteGame') && <IconButton disabled={busy} aria-label={t('table.deleteButton')} color="error" size="small"
            onClick={() => setDeleting(row.original)}><DeleteIcon fontSize="small" /></IconButton>}
        </Box>
      ),
    },
  ];

  return (
    <div>
      <Card className="p-4">
        <Box sx={{ p: 2 }}>
          <Typography variant="h4" component="h1" sx={{ mb: 2 }}>{t('game.title')}</Typography>
          {errorMessage && <Alert severity="error" sx={{ mb: 2 }} action={<Button onClick={() => void reload()}>{t('game.retry')}</Button>}>{errorMessage}</Alert>}
          {!permissions.loading && !permissions.error && !allowed('adminGames') && <Alert severity="warning">{t('game.noListPermission')}</Alert>}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label={t('game.search')} value={search} onChange={(event) => setSearch(event.target.value)} />
            <TextField select label={t('game.status')} value={status} sx={{ minWidth: 180 }} onChange={(event) => setStatus(event.target.value)}>
              <MenuItem value="">{t('game.all')}</MenuItem>
              <MenuItem value="DRAFT">{t('game.draft')}</MenuItem>
              <MenuItem value="PUBLISHED">{t('game.published')}</MenuItem>
            </TextField>
            <Button variant="contained" disabled={list.loading} onClick={() => { setPage(1); setFilters({ search, status }); }}>{t('table.filter.search')}</Button>
            <Button variant="outlined" onClick={() => { setSearch(''); setStatus(''); setPage(1); setFilters({ search: '', status: '' }); }}>{t('table.filter.reset')}</Button>
          </Stack>
        </Box>
      </Card>
      <Card className="mt-4">
        <Box sx={{ overflowX: 'auto' }}>
          <TableBasic<GameFieldsFragment, unknown>
            columns={columns} data={data?.items ?? []} isLoading={list.loading || permissions.loading}
            toolbar={<Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button onClick={() => void reload()} disabled={list.loading || busy}>{t('game.refresh')}</Button>
              {allowed('createGame') && <Button variant="contained" startIcon={<AddIcon />} disabled={busy}
                onClick={() => { setEditing(null); setDrawerOpen(true); }}>{t('table.filter.add')}</Button>}
            </Box>}
            pagination={{
              totalPage: data?.totalItems ?? 0, page: page - 1, rowsPerPage: limit,
              onPageChange: (_event: unknown, newPage: number) => setPage(newPage + 1),
              onRowsPerPageChange: (event: React.ChangeEvent<HTMLInputElement>) => { setLimit(Number(event.target.value)); setPage(1); },
              rowsPerPageOptions: [10, 25, 50],
            }}
          />
        </Box>
      </Card>
      <GameDrawer open={drawerOpen} game={editing} onClose={() => setDrawerOpen(false)} onSave={save} />
      <Dialog open={!!deleting} onClose={() => { if (!busy) setDeleting(null); }}>
        <DialogTitle>{t('game.deleteTitle')}</DialogTitle>
        <DialogContent><DialogContentText>{t('game.deleteMessage', { name: deleting?.name })}</DialogContentText>
          {operationError && <Alert severity="error" sx={{ mt: 2 }}>{operationError}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button disabled={busy} onClick={() => setDeleting(null)}>{t('table.deleteNoButton')}</Button>
          <Button disabled={busy} color="error" onClick={() => void confirmDelete()}>{t('table.deleteYesButton')}</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

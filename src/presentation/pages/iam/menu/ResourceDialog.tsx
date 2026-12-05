'use client';

import { useEffect, useState } from 'react';
import { useApolloClient } from '@apollo/client';
import { useTranslation } from 'next-i18next';
import { Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Stack, TextField } from '@mui/material';
import {
  MenuItemInput, MenuItemsQuery, ResourceDefaultViewDocument,
  ResourceDefaultViewQuery, ResourceDefaultViewQueryVariables, ResourceDocument,
  ResourceQuery, ResourceQueryVariables, RequestType, ResourcesDocument,
  ResourcesQuery, ResourcesQueryVariables,
} from '@/infrastructure/graphql/generated';

type MenuRow = MenuItemsQuery['menuItems'][number];
type ResourceOption = { id: string; name: string };
type Props = {
  open: boolean;
  parent: MenuRow | null;
  editing: MenuRow | null;
  order: number;
  onClose: () => void;
  onSave: (input: MenuItemInput) => Promise<void>;
};

export default function ResourceDialog({ open, parent, editing, order, onClose, onSave }: Props) {
  const client = useApolloClient();
  const { t } = useTranslation('common');
  const [resourceId, setResourceId] = useState('');
  const [active, setActive] = useState(true);
  const [resources, setResources] = useState<ResourceOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (open) { setResourceId(editing?.resourceId ?? ''); setActive(editing?.active ?? true); setError(''); }
  }, [open, editing]);

  useEffect(() => {
    if (!open) return;
    let mounted = true;
    setLoading(true);
    setResources([]);
    const load = async () => {
      try {
        const all: ResourceOption[] = [];
        let page = 1;
        let totalPages = 1;
        do {
          const result = await client.query<ResourcesQuery, ResourcesQueryVariables>({
            query: ResourcesDocument,
            variables: { pagination: { page, limit: 100 }, sorts: [], filters: [] },
            fetchPolicy: 'no-cache',
          });
          all.push(...result.data.resources.data.map((resource) => ({ id: resource.resourceId, name: resource.name })));
          totalPages = result.data.resources.pagination.totalPages;
          page++;
        } while (page <= totalPages && mounted);
        const eligible: ResourceOption[] = [];
        for (let offset = 0; offset < all.length && mounted; offset += 10) {
          const batch = await Promise.all(all.slice(offset, offset + 10).map(async (resource) => {
            const [view, detail] = await Promise.all([
              client.query<ResourceDefaultViewQuery, ResourceDefaultViewQueryVariables>({
                query: ResourceDefaultViewDocument, variables: { resourceId: resource.id }, fetchPolicy: 'no-cache',
              }),
              client.query<ResourceQuery, ResourceQueryVariables>({
                query: ResourceDocument, variables: { resourceId: resource.id }, fetchPolicy: 'no-cache',
              }),
            ]);
            return detail.data.resource.actions?.some((action) => action.actionId === view.data.resourceDefaultView &&
              action.requestType === RequestType.View && !!action.url.trim()) ? resource : null;
          }));
          eligible.push(...batch.filter((resource): resource is ResourceOption => resource !== null));
        }
        if (mounted) { setResources(eligible); setError(''); }
      } catch (cause: unknown) {
        if (mounted) setError(cause instanceof Error ? cause.message : t('menu.resourcesFailed'));
      } finally { if (mounted) setLoading(false); }
    };
    void load();
    return () => { mounted = false; };
  }, [open, attempt, client, t]);

  const selected = resources.find((resource) => resource.id === resourceId);
  const mayKeepInactive = editing?.resourceId === resourceId && !active;
  const save = async () => {
    const name = selected?.name ?? editing?.name;
    if (!parent || !name || (!selected && !mayKeepInactive)) {
      setError(t('menu.selectResource'));
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        name,
        description: editing?.description ?? '',
        parentId: parent.id, resourceId, icon: editing?.icon ?? '',
        order: editing?.order ?? order, active,
      });
    } catch (cause: unknown) { setError(cause instanceof Error ? cause.message : t('menu.saveFailed')); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onClose={() => { if (!saving) onClose(); }} fullWidth maxWidth="sm">
      <DialogTitle>{t(editing ? 'menu.editChild' : 'menu.addChild', { parent: parent?.name })}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {error && <Alert severity="error" action={!saving && <Button onClick={() => setAttempt((value) => value + 1)}>{t('menu.retry')}</Button>}>{error}</Alert>}
          {!loading && !error && resources.length === 0 && <Alert severity="info">{t('menu.noResources')}</Alert>}
          <TextField select label={t('menu.resource')} value={resourceId} disabled={loading || saving}
            helperText={loading ? t('menu.loadingResources') : t('menu.resourceHint')} onChange={(event) => setResourceId(event.target.value)}>
            {editing?.resourceId && !resources.some((resource) => resource.id === editing.resourceId) && <MenuItem value={editing.resourceId}>{t('menu.unavailableResource')}</MenuItem>}
            {resources.map((resource) => <MenuItem key={resource.id} value={resource.id}>{resource.name}</MenuItem>)}
          </TextField>
          <FormControlLabel label={t('menu.active')} control={<Checkbox checked={active} disabled={saving} onChange={(event) => setActive(event.target.checked)} />} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button disabled={saving} onClick={onClose}>{t('table.filter.cancel')}</Button>
        <Button variant="contained" disabled={loading || saving || !resourceId || (!selected && !mayKeepInactive)} onClick={() => void save()}>{t('menu.save')}</Button>
      </DialogActions>
    </Dialog>
  );
}

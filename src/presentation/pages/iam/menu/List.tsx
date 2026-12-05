'use client';

import { Fragment, ReactNode, useMemo, useState } from 'react';
import { useApolloClient } from '@apollo/client';
import { useTranslation } from 'next-i18next';
import {
  Alert, Box, Button, Card, Chip, Collapse, Dialog, DialogActions, DialogContent,
  DialogContentText, DialogTitle, IconButton, Switch, Table, TableBody,
  TableCell, TableHead, TableRow, Tooltip, Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import {
  MenuItemInput, MenuItemsQuery, useCreateMenuItemMutation, useDeleteMenuItemMutation,
  useMenuItemsQuery, useReorderMenuItemsMutation, useUpdateMenuItemMutation,
} from '@/infrastructure/graphql/generated';
import ParentDrawer, { ParentValues } from './ParentDrawer';
import ResourceDialog from './ResourceDialog';

type MenuRow = MenuItemsQuery['menuItems'][number];

function menuInput(item: MenuRow): MenuItemInput {
  return {
    name: item.name, description: item.description ?? '', parentId: item.parentId,
    icon: item.icon, resourceId: item.resourceId, order: item.order, active: item.active,
  };
}

export default function MenuManagementPage() {
  const { t } = useTranslation('common');
  const client = useApolloClient();
  const menus = useMenuItemsQuery({ fetchPolicy: 'no-cache' });
  const [createItem] = useCreateMenuItemMutation();
  const [updateItem] = useUpdateMenuItemMutation();
  const [deleteItem] = useDeleteMenuItemMutation();
  const [reorderItems] = useReorderMenuItemsMutation();
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [draggingId, setDraggingId] = useState('');
  const [parentDrawer, setParentDrawer] = useState(false);
  const [editingParent, setEditingParent] = useState<MenuRow | null>(null);
  const [childDialogParent, setChildDialogParent] = useState<MenuRow | null>(null);
  const [editingChild, setEditingChild] = useState<MenuRow | null>(null);
  const [deleting, setDeleting] = useState<MenuRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const items = useMemo(() => [...(menus.data?.menuItems ?? [])].sort(
    (a, b) => a.order - b.order || a.id.localeCompare(b.id),
  ), [menus.data]);
  const siblings = (parentId: string) => items.filter((item) => item.parentId === parentId);
  const initialParent = useMemo(() => editingParent ? {
    name: editingParent.name, description: editingParent.description ?? '', active: editingParent.active,
  } : undefined, [editingParent]);

  const refresh = async () => {
    await Promise.all([menus.refetch(), client.refetchQueries({ include: ['GetSuperMenus'] })]);
  };
  const retry = async () => {
    setError('');
    try { await refresh(); }
    catch (cause: unknown) { setError(cause instanceof Error ? cause.message : t('menu.loadFailed')); }
  };
  const refreshAfterSave = async () => {
    try { await refresh(); }
    catch (cause: unknown) { setError(cause instanceof Error ? cause.message : t('menu.loadFailed')); }
  };
  const toggle = (id: string) => setExpanded((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const nextOrder = (parentId: string) => Math.max(-1, ...siblings(parentId).map((item) => item.order)) + 1;

  const saveParent = async (values: ParentValues) => {
    setBusy(true);
    setError('');
    try {
      if (editingParent) await updateItem({ variables: { id: editingParent.id, input: { ...menuInput(editingParent), ...values } } });
      else await createItem({ variables: { input: { ...values, parentId: '', resourceId: '', icon: '', order: nextOrder('') } } });
      setParentDrawer(false);
      await refreshAfterSave();
    } finally { setBusy(false); }
  };
  const saveChild = async (input: MenuItemInput) => {
    setBusy(true);
    setError('');
    try {
      if (editingChild) await updateItem({ variables: { id: editingChild.id, input } });
      else await createItem({ variables: { input } });
      setChildDialogParent(null);
      await refreshAfterSave();
    } finally { setBusy(false); }
  };

  const move = async (sourceId: string, targetId: string) => {
    const source = items.find((item) => item.id === sourceId);
    const target = items.find((item) => item.id === targetId);
    if (!source || !target || sourceId === targetId || busy) return;
    if (source.parentId !== target.parentId) { setError(t('menu.sameParentOnly')); return; }
    const ids = siblings(source.parentId).map((item) => item.id);
    ids.splice(ids.indexOf(sourceId), 1);
    ids.splice(siblings(source.parentId).findIndex((item) => item.id === targetId), 0, sourceId);
    setBusy(true);
    setError('');
    try {
      const result = await reorderItems({ variables: { parentId: source.parentId, menuIds: ids } });
      if (!result.data?.reorderMenuItems) throw new Error(t('menu.orderFailed'));
      await refresh();
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : t('menu.orderFailed'));
      try { await menus.refetch(); }
      catch (reloadError: unknown) { setError(reloadError instanceof Error ? reloadError.message : t('menu.loadFailed')); }
    } finally { setBusy(false); setDraggingId(''); }
  };

  const toggleActive = async (item: MenuRow, active: boolean) => {
    setBusy(true);
    setError('');
    try { await updateItem({ variables: { id: item.id, input: { ...menuInput(item), active } } }); await refresh(); }
    catch (cause: unknown) { setError(cause instanceof Error ? cause.message : t('menu.saveFailed')); }
    finally { setBusy(false); }
  };
  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    setError('');
    try {
      const result = await deleteItem({ variables: { id: deleting.id } });
      if (!result.data?.deleteMenuItem) throw new Error(t('menu.deleteFailed'));
      setDeleting(null);
      await refresh();
    } catch (cause: unknown) { setError(cause instanceof Error ? cause.message : t('menu.deleteFailed')); }
    finally { setBusy(false); }
  };

  const renderRows = (parentId: string): ReactNode => siblings(parentId).map((item) => {
    const folder = !item.resourceId;
    const children = siblings(item.id);
    const group = siblings(parentId);
    const index = group.findIndex((entry) => entry.id === item.id);
    return (
      <Fragment key={item.id}>
        <TableRow data-menu-id={item.id}
          onDragOver={(event) => {
            if (!busy && items.find((entry) => entry.id === draggingId)?.parentId === parentId) {
              event.preventDefault(); event.dataTransfer.dropEffect = 'move';
            }
          }}
          onDrop={(event) => { event.preventDefault(); event.stopPropagation(); void move(event.dataTransfer.getData('text/plain'), item.id); }}
          sx={{ opacity: draggingId === item.id ? 0.5 : 1 }}>
          <TableCell sx={{ width: 100, whiteSpace: 'nowrap' }}>
            <Tooltip title={t('menu.dragHint')}>
              <IconButton size="small" disabled={busy} draggable={!busy} aria-label={t('menu.dragAria', { name: item.name })}
                onDragStart={(event) => { event.dataTransfer.setData('text/plain', item.id); event.dataTransfer.effectAllowed = 'move'; setDraggingId(item.id); }}
                onDragEnd={() => setDraggingId('')}
                onKeyDown={(event) => {
                  const target = event.key === 'ArrowUp' ? group[index - 1] : event.key === 'ArrowDown' ? group[index + 1] : undefined;
                  if (target) { event.preventDefault(); void move(item.id, target.id); }
                }}><DragIndicatorIcon fontSize="small" /></IconButton>
            </Tooltip>
            {folder && <IconButton size="small" disabled={busy} aria-expanded={expanded.has(item.id)} aria-label={t(expanded.has(item.id) ? 'menu.collapse' : 'menu.expand', { name: item.name })}
              onClick={() => toggle(item.id)}>{expanded.has(item.id) ? <ExpandMoreIcon /> : <ChevronRightIcon />}</IconButton>}
          </TableCell>
          <TableCell>
            <Typography fontWeight={folder ? 600 : 400}>{item.name}</Typography>
            {folder && <Chip size="small" variant="outlined" label={t('menu.childCount', { count: children.length })} sx={{ mt: 1 }} />}
          </TableCell>
          <TableCell sx={{ whiteSpace: 'pre-wrap', maxWidth: 360 }}>{item.description}</TableCell>
          <TableCell><Switch size="small" checked={item.active} disabled={busy}
            slotProps={{ input: { 'aria-label': t('menu.activeAria', { name: item.name }) } }}
            onChange={(_event, active) => void toggleActive(item, active)} /></TableCell>
          <TableCell sx={{ whiteSpace: 'nowrap' }}>
            <IconButton size="small" color="primary" disabled={busy} aria-label={t('menu.editAria', { name: item.name })} onClick={() => {
              if (folder) { setEditingParent(item); setParentDrawer(true); }
              else { setEditingChild(item); setChildDialogParent(items.find((entry) => entry.id === item.parentId) ?? null); }
            }}><EditIcon fontSize="small" /></IconButton>
            <IconButton size="small" color="error" disabled={busy} aria-label={t('menu.deleteAria', { name: item.name })} onClick={() => setDeleting(item)}><DeleteIcon fontSize="small" /></IconButton>
          </TableCell>
        </TableRow>
        {folder && <TableRow>
          <TableCell colSpan={5} sx={{ p: 0, borderBottom: expanded.has(item.id) ? undefined : 0 }}>
            <Collapse in={expanded.has(item.id)} unmountOnExit>
              <Box sx={{ p: 2, pl: { xs: 2, md: 4 }, bgcolor: 'action.hover' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="subtitle1">{t('menu.childrenOf', { name: item.name })}</Typography>
                  <Button variant="outlined" size="small" startIcon={<AddIcon />} disabled={busy} aria-label={t('menu.addChildAria', { name: item.name })}
                    onClick={() => { setEditingChild(null); setChildDialogParent(item); }}>{t('menu.addMenu')}</Button>
                </Box>
                {children.length ? <Table size="small"><TableBody>{renderRows(item.id)}</TableBody></Table> : <Typography color="text.secondary">{t('menu.noChildren')}</Typography>}
              </Box>
            </Collapse>
          </TableCell>
        </TableRow>}
      </Fragment>
    );
  });

  return (
    <div>
      <Card className="p-4">
        <Box sx={{ p: 2 }}>
          <Typography variant="h4" component="h1">{t('menu.title')}</Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>{t('menu.dragHint')}</Typography>
          {(error || menus.error) && <Alert severity="error" sx={{ mt: 2 }} action={<Button disabled={busy} onClick={() => void retry()}>{t('menu.retry')}</Button>}>{error || menus.error?.message}</Alert>}
        </Box>
      </Card>
      <Card className="mt-4">
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
          <Button disabled={busy || menus.loading} onClick={() => void retry()}>{t('menu.refresh')}</Button>
          <Button variant="contained" startIcon={<AddIcon />} disabled={busy || menus.loading || !!menus.error} onClick={() => { setEditingParent(null); setParentDrawer(true); }}>{t('menu.addMenu')}</Button>
        </Box>
        {menus.loading && !menus.data ? <Typography sx={{ p: 3 }}>{t('menu.loading')}</Typography> : <Box sx={{ overflowX: 'auto' }}>
          <Table>
            <TableHead><TableRow>
              <TableCell>{t('menu.order')}</TableCell><TableCell>{t('menu.name')}</TableCell>
              <TableCell>{t('menu.description')}</TableCell><TableCell>{t('menu.active')}</TableCell><TableCell>{t('menu.actions')}</TableCell>
            </TableRow></TableHead>
            <TableBody>{renderRows('')}</TableBody>
          </Table>
          {!siblings('').length && !menus.error && <Typography sx={{ p: 3 }}>{t('menu.empty')}</Typography>}
        </Box>}
      </Card>
      <ParentDrawer open={parentDrawer} initial={initialParent} onClose={() => setParentDrawer(false)} onSave={saveParent} />
      <ResourceDialog open={!!childDialogParent} parent={childDialogParent} editing={editingChild}
        order={childDialogParent ? nextOrder(childDialogParent.id) : 0} onClose={() => setChildDialogParent(null)} onSave={saveChild} />
      <Dialog open={!!deleting} onClose={() => { if (!busy) setDeleting(null); }}>
        <DialogTitle>{t('menu.deleteTitle')}</DialogTitle>
        <DialogContent><DialogContentText>{t('menu.deleteMessage', { name: deleting?.name })}</DialogContentText>
          {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        </DialogContent>
        <DialogActions><Button disabled={busy} onClick={() => setDeleting(null)}>{t('table.deleteNoButton')}</Button>
          <Button color="error" disabled={busy} onClick={() => void confirmDelete()}>{t('table.deleteYesButton')}</Button></DialogActions>
      </Dialog>
    </div>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'next-i18next';
import { Alert, Button, Card, CardContent, CardMedia, Grid, Pagination, Stack, TextField, Typography } from '@mui/material';
import { usePublicGamesQuery } from '@/infrastructure/graphql/generated';

export default function PublicCatalogPage() {
  const { t } = useTranslation('common');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [retryError, setRetryError] = useState('');
  const { data, loading, error, refetch } = usePublicGamesQuery({
    variables: { search: appliedSearch, page, limit: 24 },
    fetchPolicy: 'no-cache',
    context: { fetchOptions: { credentials: 'omit' } },
  });
  const catalog = data?.publicGames;

  const retry = async () => {
    try {
      setRetryError('');
      await refetch();
    } catch (cause: unknown) {
      setRetryError(cause instanceof Error ? cause.message : t('game.requestFailed'));
    }
  };

  return (
    <main style={{ maxWidth: 1120, margin: '0 auto', padding: 24, width: '100%' }}>
      <Typography variant="h4" component="h1" sx={{ mb: 3 }}>{t('game.catalogTitle')}</Typography>
      <Stack component="form" direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3 }}
        onSubmit={(event) => { event.preventDefault(); setRetryError(''); setPage(1); setAppliedSearch(search.trim()); }}>
        <TextField label={t('game.search')} value={search} onChange={(event) => setSearch(event.target.value)} slotProps={{ htmlInput: { maxLength: 100 } }} />
        <Button type="submit" variant="contained">{t('table.filter.search')}</Button>
        <Button variant="outlined" onClick={() => { setSearch(''); setAppliedSearch(''); setPage(1); setRetryError(''); }}>{t('table.filter.reset')}</Button>
        <Button component={Link} href="/admin">{t('game.admin')}</Button>
      </Stack>
      {loading && <Typography>{t('game.loading')}</Typography>}
      {(error || retryError) && <Alert severity="error" action={<Button onClick={() => void retry()}>{t('game.retry')}</Button>}>{retryError || error?.message}</Alert>}
      {!loading && !error && !retryError && catalog?.items.length === 0 && <Typography>{t('game.empty')}</Typography>}
      {!loading && !error && !retryError && (
        <>
          <Grid container spacing={2}>
            {catalog?.items.map((game) => (
              <Grid key={game.slug} size={{ xs: 12, sm: 6, md: 4 }}>
                <Card component={Link} href={`/games/${game.slug}`} sx={{ textDecoration: 'none', height: '100%' }}>
                  {game.coverUrl && <CardMedia component="img" height="180" image={game.coverUrl} alt={game.name} loading="lazy" />}
                  <CardContent>
                    <Typography variant="h6">{game.name}</Typography>
                    <Typography color="text.secondary">{game.summary}</Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
          {!!catalog?.totalItems && <Pagination sx={{ mt: 3 }} count={Math.ceil(catalog.totalItems / 24)} page={page} onChange={(_event, nextPage) => setPage(nextPage)} />}
        </>
      )}
    </main>
  );
}

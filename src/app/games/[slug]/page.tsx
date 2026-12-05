'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useTranslation } from 'next-i18next';
import { Alert, Button, Stack, Typography } from '@mui/material';
import { usePublicGameQuery } from '@/infrastructure/graphql/generated';

export default function GamePage() {
  const { slug } = useParams<{ slug: string }>();
  const { t } = useTranslation('common');
  const [frameState, setFrameState] = useState<'loading' | 'loaded' | 'timeout'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [retryError, setRetryError] = useState('');
  const { data, error, loading, refetch } = usePublicGameQuery({
    variables: { slug }, fetchPolicy: 'no-cache',
    context: { fetchOptions: { credentials: 'omit' } },
  });
  const game = data?.publicGame;

  useEffect(() => {
    setFrameState('loading');
    if (!game?.frameUrl) return;
    const timer = setTimeout(() => setFrameState((state) => state === 'loaded' ? state : 'timeout'), 30000);
    return () => clearTimeout(timer);
  }, [game?.frameUrl, attempt]);

  const retry = async () => {
    try {
      setRetryError('');
      await refetch();
      setAttempt((value) => value + 1);
    } catch (cause: unknown) {
      setRetryError(cause instanceof Error ? cause.message : t('game.requestFailed'));
    }
  };
  const notFound = error?.graphQLErrors.some((item) => ['5', '404', 'NOT_FOUND'].includes(String(item.extensions?.code)));

  return (
    <main style={{ width: '100%', padding: 24 }}>
      <Button component={Link} href="/">{t('game.back')}</Button>
      {loading && <Typography>{t('game.loading')}</Typography>}
      {(error || retryError) && <Alert severity="error" action={<Button onClick={() => void retry()}>{t('game.retry')}</Button>}>
        {notFound ? t('game.notFound') : retryError || error?.message}
      </Alert>}
      {!loading && !error && !retryError && !game && <Alert severity="info">{t('game.notFound')}</Alert>}
      {!loading && !error && !retryError && game && (
        <Stack spacing={2}>
          <Typography variant="h4" component="h1">{game.game.name}</Typography>
          <Typography>{game.game.summary}</Typography>
          {!game.mobileSupported && <Alert severity="info" sx={{ display: { xs: 'flex', md: 'none' } }}>{t('game.desktopRecommended')}</Alert>}
          {frameState === 'loading' && <Typography>{t('game.frameLoading')}</Typography>}
          {frameState === 'timeout' && <Alert severity="warning" action={<Button onClick={() => setAttempt((value) => value + 1)}>{t('game.retry')}</Button>}>{t('game.frameTimeout')}</Alert>}
          <iframe key={`${slug}-${game.frameUrl}-${attempt}`} title={game.game.name} src={game.frameUrl} sandbox="allow-scripts"
            onLoad={() => setFrameState('loaded')} style={{ width: '100%', height: '80vh', border: 0 }} />
          {frameState === 'loaded' && <Typography>{t('game.frameLoaded')}</Typography>}
        </Stack>
      )}
    </main>
  );
}

import { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import { supabase } from '@/lib/supabase';
import { useBudgetStore } from '@/lib/store';
import type { Session } from '@supabase/supabase-js';

function AuthGuard({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const router = useRouter();
  const segments = useSegments();
  const { loadFromSupabase, clearLocalState, loadWeeklyBudget } = useBudgetStore();

  useEffect(() => {
    loadWeeklyBudget();
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
      if (data.session?.user) loadFromSupabase(data.session.user.id);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (s?.user) loadFromSupabase(s.user.id);
      else clearLocalState();
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (checking) return;
    const inAuthGroup = segments[0] === 'auth';
    if (!session && !inAuthGroup) router.replace('/auth');
    if (session && inAuthGroup) router.replace('/(tabs)');
  }, [session, checking, segments]);

  if (checking) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc' }}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <AuthGuard>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="auth" />
      </Stack>
    </AuthGuard>
  );
}

import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/lib/theme';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

const TABS: { name: string; label: string; icon: IoniconsName; iconFocused: IoniconsName }[] = [
  { name: 'index',        label: 'Dashboard',  icon: 'grid-outline',        iconFocused: 'grid' },
  { name: 'cards',        label: 'Cards',      icon: 'card-outline',        iconFocused: 'card' },
  { name: 'accounts',     label: 'Accounts',   icon: 'wallet-outline',      iconFocused: 'wallet' },
  { name: 'bills',        label: 'Bills',      icon: 'calendar-outline',    iconFocused: 'calendar' },
  { name: 'income',       label: 'Income',     icon: 'trending-up-outline', iconFocused: 'trending-up' },
  { name: 'expenses',     label: 'Expenses',   icon: 'receipt-outline',     iconFocused: 'receipt' },
  { name: 'settings',     label: 'Settings',   icon: 'settings-outline',    iconFocused: 'settings' },
];

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: colors.border,
          height: 82,
          paddingBottom: 20,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label,
            tabBarIcon: ({ focused, color }) => (
              <Ionicons name={focused ? tab.iconFocused : tab.icon} size={22} color={color} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

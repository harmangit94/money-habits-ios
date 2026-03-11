# My Budget — iOS App

## Stack
- **Framework:** Expo SDK 55 + Expo Router (file-based navigation)
- **Language:** TypeScript
- **Styling:** React Native StyleSheet (no Tailwind — use `lib/theme.ts` constants)
- **State:** Zustand (`lib/store.ts`)
- **Backend:** Supabase (same project as web app — shared database)
- **Auth:** Supabase email/password, session persisted via AsyncStorage
- **Currency:** AUD

## Key Files
- `types/index.ts` — all shared types (identical to web app)
- `lib/store.ts` — Zustand store with all CRUD + Supabase sync
- `lib/utils.ts` — formatCurrency, getNextDueDate, getCardGradient, CATEGORIES, CARD_COLORS
- `lib/supabase.ts` — Supabase client with AsyncStorage session
- `lib/theme.ts` — design tokens: `colors`, `spacing`, `radius`, `font`
- `components/Select.ts` — custom bottom-sheet select picker

## Navigation (Expo Router tabs)
`(tabs)/index` → Dashboard
`(tabs)/cards` → Credit Cards
`(tabs)/accounts` → Accounts
`(tabs)/bills` → Bills
`(tabs)/income` → Income
`(tabs)/expenses` → Expenses
`(tabs)/settings` → Settings
`auth` → Login/Sign up screen

## Supabase Tables (shared with web app)
- `credit_cards` (id, user_id, name, balance, credit_limit, color, last_four)
- `accounts` (id, user_id, name, balance, account_type, color)
- `transactions` (id, user_id, card_id, account_id, amount, description, date, category, type)
- `bills` (id, user_id, name, amount, last_paid_date, frequency, category)
- `income_entries` (id, user_id, amount, description, date, source)

## Conventions
- Use `colors`, `spacing`, `radius`, `font` from `lib/theme.ts` — never hardcode values
- Use `LinearGradient` from `expo-linear-gradient` for card visuals
- Use `Ionicons` from `@expo/vector-icons` for all icons
- Use `useSafeAreaInsets()` for top padding on screens
- Modals use `presentationStyle="pageSheet"` with `animationType="slide"`
- Delete confirmations always use `Alert.alert()` with destructive action
- Use `components/Select.tsx` for all dropdowns (custom bottom-sheet picker)
- "Transactions" is called **Expenses** in the UI
- Credit card balance = `limit - availableCredit`
- % shown = **remaining**, not used

## Commands
```bash
npx expo start          # start dev server (scan QR with Expo Go)
npx expo run:ios        # build and run in iOS Simulator (requires Xcode)
npx expo run:android    # build and run on Android emulator
```

## Running in Xcode
1. `npx expo run:ios` — generates `ios/` folder and builds
2. Or open `ios/MyBudget.xcworkspace` in Xcode directly
3. Requires: Xcode + CocoaPods (`sudo gem install cocoapods`)

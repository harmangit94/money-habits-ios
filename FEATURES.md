# My Budget — Feature Reference

A complete reference of every screen, feature, and interaction in the app.

---

## Table of Contents

1. [Dashboard](#dashboard)
2. [Bills](#bills)
3. [Credit Cards](#credit-cards)
4. [Accounts](#accounts)
5. [Expenses](#expenses)
6. [Income](#income)
7. [Settings](#settings)
8. [Data & Sync](#data--sync)

---

## Dashboard

The home screen. Gives a full financial snapshot at a glance.

### Header
- Time-aware greeting (Good morning / afternoon / evening)
- Quick **Add Expense** button in the top right

### Hero Cards
Two large cards at the top:
- **Account Balance** — total balance across all accounts
- **Credit Owed** — total balance owed across all credit cards (shown in red)

### Summary Grid (5 cards)
| Card | What it shows |
|---|---|
| This Week Income | Total income entries for the current Mon–Sun week |
| Bills This Month | Count of bills due in the current calendar month |
| Cash Flow | Difference between monthly income and expenses (green = positive, red = negative) |
| Credit Available | Sum of available credit across all cards |
| Total Savings | Mirrors total account balance |

### Weekly Budget
- Set a weekly spending budget; tracks expenses from Monday–Sunday
- Progress bar colour-coded: green (< 70%), orange (70–89%), red (90%+)
- Shows "Over by $X" in red if exceeded
- **Tap** to set the budget; **long-press** to edit or remove it
- Resets automatically every Monday

### Due This Week
- Only shown when bills are due within the current week
- Each bill shows name, due date, urgency dot (red if ≤ 3 days, orange otherwise), and amount
- "See all" link navigates to the Bills screen

### Credit Cards Summary
- Only shown when cards exist
- Each card shows name, available credit percentage, progress bar, and balance owed

### Recent Expenses
- Last 5 transactions, newest first
- Each row: description, category, date, amount (− red for expense, + green for deposit)
- "See all" link navigates to the Expenses screen
- Empty state prompts to log a first expense

### Quick Add Expense
Accessible from the header button, the floating action button (FAB), or the empty state prompt.

Fields:
- **Description** (required)
- **Amount** (required, AUD)
- **Category** — 9 options: Housing, Food, Transport, Entertainment, Health, Shopping, Utilities, Personal, Other
- **Charge to** — None / Credit Card / Debit Account
- **Credit Card** (shown if Credit Card selected)
- **Account** (shown if Debit Account selected)

Adding an expense immediately adjusts the linked card or account balance.

---

## Bills

Tracks recurring bills and their due dates.

### Header
- Estimated monthly cost subtitle (calculated from all bill frequencies)
- **+** button to add a new bill

### Sections
Bills are sorted by next due date and split into:
- **Due This Week** — bills due within the current Mon–Sun week, with a count badge
- **Upcoming** — all remaining bills

### Bill Card
Each bill card shows:
- **Urgency bar** (left edge): red (overdue / ≤ 3 days), orange (4–7 days), green (8+ days)
- Bill name, category, next due date, last paid date
- Linked account badge: "💳 Linked to card" or "🏦 Linked to account"
- Amount and urgency badge ("Today", "Xd left", or "Overdue")

### Marking a Bill Paid
- **"Mark Paid"** — prompts to choose whether to also charge an account
- **"Paid (auto-expense)"** — if a card/account is pre-linked, automatically creates an expense transaction and updates the balance
- Updates the bill's last paid date to today

### Editing & Deleting
- Pencil icon opens the edit form; changes are saved to Supabase
- Trash icon asks for confirmation before deleting

### Bill Form (Add / Edit)
Fields:
- **Bill Name** (required)
- **Amount** (required)
- **Last Paid Date** — defaults to today for new bills
- **Frequency** — Weekly, Bi-weekly, Monthly, Quarterly, Yearly
- **Category**
- **Charge to Account** (optional) — links a card or account; an expense is auto-created each time the bill is marked paid

---

## Credit Cards

Manages credit card accounts.

### Header
- Total owed (red) and total available credit (green) across all cards

### Card Display
Each card renders as a coloured gradient with:
- Card type label, name, and last 4 digits (optional)
- Circular badge showing **% of limit remaining**
- Balance Owed / Available / Limit breakdown

### Recent Expenses
Last 3 transactions linked to each card, shown below the card visual.

### Editing & Deleting
- Pencil icon opens the edit form
- Trash icon deletes the card and all its associated transactions (with confirmation)

### Card Form (Add / Edit)
Fields:
- **Card Name** (required)
- **Credit Limit** (required)
- **Available Credit** (required) — balance is auto-calculated as `limit − available`
- **Last 4 Digits** (optional, max 4 digits)
- **Colour** — 6 gradient options: Blue, Purple, Green, Red, Dark, Gold

---

## Accounts

Manages bank/cash accounts.

### Header
- Total balance across all accounts (green)

### Account Display
Each account renders as a coloured gradient with:
- Account type (Checking / Savings / Cash) and name
- Current balance

### Recent Transactions
Last 3 transactions linked to each account, shown below the account visual.

### Editing & Deleting
- Pencil icon opens the edit form
- Trash icon deletes the account and all its associated transactions (with confirmation)

### Account Form (Add / Edit)
Fields:
- **Account Name** (required)
- **Current Balance** (defaults to 0)
- **Account Type** — Checking, Savings, Cash
- **Colour** — same 6 options as cards

---

## Expenses

Full transaction log with filtering and CSV import.

### Header
- Total transaction count
- **Import CSV** button and **Add** button

### Filters
- Chip bar: **All** / **Expenses** / **Deposits**
- Running totals shown alongside filters: total spent (red) and total deposited (green)

### Transaction List
Sorted newest first. Each row shows:
- Expense (red ↑) or Deposit (green ↓) icon
- Description, category badge, linked account badge
- Date and amount (coloured by type)
- Trash icon to delete (with confirmation)

### CSV Import
Import multiple transactions at once.

**Format:** `date, description, amount, category, type`

Example:
```
date,description,amount,category,type
2024-01-15,Netflix,15.99,Entertainment,expense
2024-01-20,Salary,3000,Personal,deposit
```

- Header row is optional (auto-detected)
- **Preview** step validates each row and shows errors with row numbers
- Errors list specific issues (invalid date, unknown category, etc.)
- Preview shows the first 10 valid rows before confirming import

**Validation rules:**
- Date must be a valid date
- Amount must be a positive number
- Category must be one of the 9 valid options
- Type must be `expense` or `deposit`

### Add/Edit Expense Form
Fields:
- **Type toggle** — Expense (red) or Deposit / Payment (green)
- **Description** (required)
- **Amount** (required)
- **Date** (defaults to today)
- **Category**
- **Charge to** — None / Credit Card / Debit Account
- **Credit Card** or **Account** (conditional)

---

## Income

Tracks income entries with a weekly summary.

### Header
- Current week range (Mon – Sun)
- **+** button to add income

### Stats Cards
- **This Week** — total and count of entries in the current week
- **All Time** — grand total and count of all entries

### Income List
Sorted newest first. Each row shows:
- Description and source (if provided)
- "This week" badge for entries in the current week
- Date and amount (+green)
- Trash icon to delete (with confirmation)

### Add Income Form
Fields:
- **Description** (required)
- **Amount** (required)
- **Date** (defaults to today)
- **Source** (optional, e.g. "Employer", "Freelance")

---

## Settings

App preferences and data management.

### Data Summary
5-column grid showing total counts for: Credit Cards, Accounts, Transactions, Bills, Income Entries.

### About
- Data sync note (Supabase, shared with web app)
- Currency: Australian Dollar (AUD)

### Danger Zone
- **Clear All Data** — permanently deletes all data from Supabase and local state. Requires confirmation.

### Sign Out
- Confirms before signing out, clears local state, returns to the login screen.

---

## Data & Sync

### Backend
- All data stored in Supabase, shared with the web app
- Every create/update/delete is synced immediately
- Data is scoped per user (`user_id` filter on all tables)

### Tables
| Table | Key fields |
|---|---|
| `credit_cards` | id, user_id, name, balance, credit_limit, color, last_four |
| `accounts` | id, user_id, name, balance, account_type, color |
| `transactions` | id, user_id, amount, description, date, category, type, card_id, account_id |
| `bills` | id, user_id, name, amount, last_paid_date, frequency, category, card_id, account_id |
| `income_entries` | id, user_id, amount, description, date, source |

### Local Storage
- Weekly budget target stored locally in AsyncStorage (key: `weekly_budget`)

### Balance Updates
- Adding an expense to a card/account **decreases** its balance
- Adding a deposit **increases** it
- Deleting a transaction **reverses** the balance change
- Marking a bill paid with a linked account automatically creates the expense transaction

### Estimated Monthly Bill Cost
Each bill's contribution is normalised to a monthly figure:
| Frequency | Multiplier |
|---|---|
| Weekly | × 4.33 |
| Bi-weekly | × 2.17 |
| Monthly | × 1 |
| Quarterly | × 0.33 |
| Yearly | × 0.083 |

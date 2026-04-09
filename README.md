# Finance Tracker — Expense Manager

A polished **Finance Manager / Expense Tracker** mobile app built with **React Native + Expo SDK 54**. Fully offline — all data is stored locally via **AsyncStorage** with no backend.

## Download APK

[**Download APK (Android)**](https://github.com/Shrutis3004/FinanceTracker/releases/download/v1.0.0/FinanceTracker-v1.0.0.apk)

## Demo Video

[**Watch Screen Recording on Google Drive**](https://drive.google.com/file/d/1zBzZBk2LwACJ6H1ZQbM0vPitntrPNQJg/view?usp=sharing)

## Screenshots

<p float="left">
  <img src="screenshots/01-signin.jpeg" width="180" />
  <img src="screenshots/02-signup.jpeg" width="180" />
  <img src="screenshots/03-home.jpeg" width="180" />
  <img src="screenshots/04-income.jpeg" width="180" />
  <img src="screenshots/05-card.jpeg" width="180" />
  <img src="screenshots/06-expenses.jpeg" width="180" />
  <img src="screenshots/07-balances.jpeg" width="180" />
  <img src="screenshots/08-profile.jpeg" width="180" />
  <img src="screenshots/09-history.jpeg" width="180" />
</p>

## Features

### Core
- Add income and expenses with form validation
- Track transactions by predefined + custom categories (icons + colors)
- Monthly summary: total income, total expenses, remaining balance
- Gradient-based fintech UI (dark + light mode toggle)
- Bottom tab navigation (Home, Balances, Profile)
- Smooth animations (micro interactions + screen transitions)
- Keyboard handling (KeyboardAvoidingView + softwareKeyboardLayoutMode resize)
- APK build delivery via EAS Build

### Advanced
- **Multi-card support** — add multiple credit cards with 16-digit validation + non-past expiry
- **Payment source tagging** — every expense is tagged as paid from Income or a specific Card
- **Per-month income** — add income for different months; switch via month dropdown
- **Per-source budget validation** — expenses are blocked when the selected source has insufficient balance
- **Swipeable Income/Card section** — swipe to switch between income and credit card views on Home + Balances
- **Calendar date picker** — custom-built calendar grid modal for all date inputs
- **Custom categories** — "Other" chip opens an inline input for a custom category name
- **Swipe to delete** — swipe left or right on any transaction to reveal delete action with confirmation modal
- **Auto-archive on last delete** — when last income/card is deleted, all related expenses are soft-archived (stats reset to zero but history preserved)
- **Transaction history** — Profile > Show History shows every transaction including archived ones
- **App tour** — 11-step onboarding modal on first signup
- **Theme color palette** — 16 accent colors; changes propagate to every component including glossy logo, charts, pills
- **Dark / Light mode** — full theme toggle including bottom nav bar
- **Login video background** — looping bundled mp4 via expo-video with white fallback

### Charts
- **Glossy donut pie chart** — SVG stroke-based with rounded ends, gradient overlay, click-to-pop slices
- **Stacked-ellipses bar chart** — coin-stack style bars with glossy gradient, axis titles, animated growth
- **Spending by Category** — Weekly (bar chart) + Monthly (pie chart) with Categories/Weeks sub-toggle

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React Native 0.81.5 + Expo SDK 54 |
| Language | JavaScript (ES2020+) |
| Navigation | React Navigation v7 (native-stack + bottom-tabs) |
| State | React Context (Auth, Finance, Card, Theme) |
| Storage | AsyncStorage (offline-first, no backend) |
| Charts | react-native-svg |
| Gestures | react-native-gesture-handler + react-native-reanimated |
| Video | expo-video |
| Icons | @expo/vector-icons (Ionicons) + expo-font |
| Gradients | expo-linear-gradient |
| Build | EAS Build (preview profile → APK) |

## Project Structure

```
App2/
├── App.js                          # Providers + auth gate + font preload
├── index.js
├── app.json                        # Expo config (icons, splash, plugins, EAS)
├── eas.json                        # APK preview + AAB production profiles
├── package.json
├── assets/
│   ├── icon.png / adaptive-icon.png / splash-icon.png / favicon.png
│   ├── source-logo.png             # Source image for icon generation
│   └── login-bg-video.mp4          # Auth screen background video
├── scripts/
│   └── make-icons.js               # Sharp-based icon generator
└── src/
    ├── components/                  # 16 reusable UI components
    │   ├── AddCardModal.js          # Animated card form with rotating gradient ring
    │   ├── AppTour.js               # 11-step onboarding modal
    │   ├── BarChart.js              # Stacked-ellipses SVG bar chart
    │   ├── CalendarPickerModal.js   # Custom calendar date picker
    │   ├── CardDisplay.js           # Full credit card view with animated sheen
    │   ├── CardDetailModal.js       # Modal wrapper for CardDisplay
    │   ├── CardListItem.js          # Compact card row
    │   ├── ConfirmModal.js          # Reusable destructive-action confirmation
    │   ├── EmptyState.js            # Pulsing themed empty state
    │   ├── GlossyLogo.js           # Layered gradient logo (theme-reactive)
    │   ├── HistoryModal.js          # Full transaction history viewer
    │   ├── IncomeCard.js            # Green gradient income card
    │   ├── MonthPickerModal.js      # Month selection for per-month income
    │   ├── PieChart.js              # Glossy donut SVG pie chart with click-to-pop
    │   ├── SwipeableSourceCard.js   # Income/Card switcher via swipe gestures
    │   ├── SwipeTabs.js             # Horizontal swipe to switch bottom tabs
    │   ├── Toast.js                 # Modal-based persistent/auto-dismiss toast
    │   └── VideoBackground.js       # Looping video for auth screens
    ├── constants/
    │   └── categories.js            # Expense + income category definitions
    ├── context/
    │   ├── AuthContext.js           # User auth with multi-account support
    │   ├── CardContext.js           # Credit card CRUD
    │   ├── FinanceContext.js        # Transactions + stats + per-source budgets
    │   └── WeeksContext.js          # Week range management
    ├── navigation/
    │   └── RootNavigator.js         # Auth gate + custom floating bottom tab bar
    ├── screens/
    │   ├── AddTransactionScreen.js  # Income/Expense form with validation
    │   ├── BalancesScreen.js        # Summary cards + spending charts
    │   ├── HomeScreen.js            # Transaction list + source switcher
    │   ├── ProfileScreen.js         # User settings + theme + history
    │   ├── SignInScreen.js          # Login with video background
    │   └── SignUpScreen.js          # Registration with video background
    └── theme/
        └── ThemeContext.js          # Dark/light tokens + custom accent persistence
```

## Setup

```bash
# 1. Clone the repo
git clone https://github.com/Shrutis3004/FinanceTracker.git
cd FinanceTracker

# 2. Install dependencies
npm install

# 3. Start the dev server
npx expo start

# 4. Scan the QR code with Expo Go (SDK 54)
```

## Build APK

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

The `preview` profile outputs a directly installable `.apk` file.

## Data Model

- **Transactions**: income/expense entries with payment source tagging, per-month tracking, soft-archive support
- **Cards**: credit cards with 16-digit number, holder, expiry, limit
- **Users**: multi-account auth with session management
- All data persisted locally via AsyncStorage — no backend required.

## License

MIT
